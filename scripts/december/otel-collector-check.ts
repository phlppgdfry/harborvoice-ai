// OpenTelemetry for Nora (10 Dec 2026). ElevenLabs does not push traces to a
// collector: it returns OTLP-shaped JSON (GET conversation ?format=opentelemetry,
// the post-call webhook, or the Enterprise-only monitoring socket). This script
// fetches that JSON, encodes it as OTLP protobuf (ExportTraceServiceRequest) and
// sends it to an OTLP/HTTP collector (default http://127.0.0.1:4318/v1/traces,
// e.g. Vector's opentelemetry source), which only accepts protobuf.
//   node --env-file=.env.local --import tsx scripts/december/otel-collector-check.ts conv_... [conv_...]
// Hosted backend (22 Dec, Grafana Cloud Tempo): set OTLP_TRACES_ENDPOINT to the
// stack's OTLP gateway + /v1/traces, OTLP_BASIC_USER to the instance ID and
// OTLP_TOKEN_FILE to a file holding an access-policy token with traces:write.
// The token is read from the file and never printed. OTLP_REPORT picks the
// output file (default docs/december/otel-collector-check.json).
import { readFileSync, writeFileSync } from "node:fs";

const ENDPOINT =
  process.env.OTLP_TRACES_ENDPOINT || "http://127.0.0.1:4318/v1/traces";
const AUTH =
  process.env.OTLP_BASIC_USER && process.env.OTLP_TOKEN_FILE
    ? "Basic " +
      Buffer.from(
        `${process.env.OTLP_BASIC_USER}:${readFileSync(process.env.OTLP_TOKEN_FILE, "utf8").trim()}`,
      ).toString("base64")
    : undefined;
const REPORT =
  process.env.OTLP_REPORT || "docs/december/otel-collector-check.json";

// --- minimal protobuf writer -------------------------------------------------
const varint = (n: bigint) => {
  const out: number[] = [];
  do {
    let b = Number(n & 0x7fn);
    n >>= 7n;
    if (n) b |= 0x80;
    out.push(b);
  } while (n);
  return Buffer.from(out);
};
const tag = (field: number, wire: number) =>
  varint(BigInt((field << 3) | wire));
const bytes = (field: number, b: Buffer) =>
  Buffer.concat([tag(field, 2), varint(BigInt(b.length)), b]);
const str = (field: number, s?: string) =>
  s ? bytes(field, Buffer.from(s, "utf8")) : Buffer.alloc(0);
const hex = (field: number, h?: string) =>
  h ? bytes(field, Buffer.from(h, "hex")) : Buffer.alloc(0);
const fixed64 = (field: number, v?: string) => {
  if (!v) return Buffer.alloc(0);
  const b = Buffer.alloc(8);
  b.writeBigUInt64LE(BigInt(v));
  return Buffer.concat([tag(field, 1), b]);
};
const enumv = (field: number, v?: number) =>
  v ? Buffer.concat([tag(field, 0), varint(BigInt(v))]) : Buffer.alloc(0);

type AnyValue = {
  stringValue?: string;
  boolValue?: boolean;
  intValue?: string | number;
  doubleValue?: number;
};
const anyValue = (v: AnyValue): Buffer => {
  if (v.stringValue !== undefined)
    return str(1, v.stringValue).length
      ? str(1, v.stringValue)
      : bytes(1, Buffer.alloc(0));
  if (v.boolValue !== undefined)
    return Buffer.concat([tag(2, 0), varint(v.boolValue ? 1n : 0n)]);
  if (v.intValue !== undefined)
    return Buffer.concat([
      tag(3, 0),
      varint(BigInt.asUintN(64, BigInt(v.intValue))),
    ]);
  if (v.doubleValue !== undefined) {
    const b = Buffer.alloc(8);
    b.writeDoubleLE(v.doubleValue);
    return Buffer.concat([tag(4, 1), b]);
  }
  return str(1, JSON.stringify(v));
};
const keyValue = (field: number, kv: { key: string; value: AnyValue }) =>
  bytes(field, Buffer.concat([str(1, kv.key), bytes(2, anyValue(kv.value))]));
const attrs = (field: number, list: { key: string; value: AnyValue }[] = []) =>
  Buffer.concat(list.map((a) => keyValue(field, a)));

function encode(otlp: any): Buffer {
  return Buffer.concat(
    otlp.resourceSpans.map((rs: any) =>
      bytes(
        1,
        Buffer.concat([
          bytes(1, attrs(1, rs.resource?.attributes)),
          ...rs.scopeSpans.map((ss: any) =>
            bytes(
              2,
              Buffer.concat([
                ss.scope
                  ? bytes(
                      1,
                      Buffer.concat([
                        str(1, ss.scope.name),
                        str(2, ss.scope.version),
                      ]),
                    )
                  : Buffer.alloc(0),
                ...ss.spans.map((s: any) =>
                  bytes(
                    2,
                    Buffer.concat([
                      hex(1, s.traceId),
                      hex(2, s.spanId),
                      hex(4, s.parentSpanId),
                      str(5, s.name),
                      enumv(6, s.kind),
                      fixed64(7, s.startTimeUnixNano),
                      fixed64(8, s.endTimeUnixNano),
                      attrs(9, s.attributes),
                      s.status
                        ? bytes(
                            15,
                            Buffer.concat([
                              str(2, s.status.message),
                              enumv(3, s.status.code),
                            ]),
                          )
                        : Buffer.alloc(0),
                    ]),
                  ),
                ),
              ]),
            ),
          ),
        ]),
      ),
    ),
  );
}

const results = [];
for (const id of process.argv.slice(2).filter((a) => a.startsWith("conv_"))) {
  const r = await fetch(
    `https://api.elevenlabs.io/v1/convai/conversations/${id}?format=opentelemetry`,
    {
      headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY! },
    },
  );
  const j = await r.json();
  const otlp = j.otlp_traces;
  if (!otlp?.resourceSpans) {
    console.log(
      id,
      "no otlp_traces",
      r.status,
      JSON.stringify(j).slice(0, 200),
    );
    continue;
  }
  const spans = otlp.resourceSpans.flatMap((rs: any) =>
    rs.scopeSpans.flatMap((ss: any) => ss.spans),
  );
  const body = encode(otlp);
  const send = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": "application/x-protobuf",
      ...(AUTH ? { authorization: AUTH } : {}),
    },
    body: new Uint8Array(body),
  });
  results.push({
    conversationId: id,
    traceId: spans[0]?.traceId,
    spans: spans.length,
    spanNames: [...new Set(spans.map((s: any) => s.name))],
    protobufBytes: body.length,
    collectorStatus: send.status,
  });
  console.log(
    id,
    spans.length,
    "spans,",
    body.length,
    "bytes ->",
    send.status,
    (await send.text()).slice(0, 120),
  );
}
writeFileSync(
  REPORT,
  JSON.stringify(
    { checkedAt: new Date().toISOString(), collector: ENDPOINT, results },
    null,
    2,
  ) + "\n",
);

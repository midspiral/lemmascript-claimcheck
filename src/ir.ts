// Minimal shape of the `lsc extract` JSON that this tool reads. LemmaScript's
// full Raw IR (rawir.ts) has many more fields; we declare only what we consume,
// so the package depends on the stable `lsc extract` output contract rather than
// on LemmaScript's source layout.
export type Ty =
  | { kind: "bool" }
  | { kind: "nat"; big?: boolean }
  | { kind: "int"; big?: boolean }
  | { kind: "real" }
  | { kind: "string"; values?: string[] }
  | { kind: "void" }
  | { kind: "null" }
  | { kind: "array"; elem: Ty }
  | { kind: "tuple"; elems: Ty[] }
  | { kind: "map"; key: Ty; value: Ty; record?: boolean }
  | { kind: "set"; elem: Ty }
  | { kind: "optional"; inner: Ty; absent?: "undefined" | "null"; fromNullish?: true }
  | { kind: "nullish"; inner: Ty }
  | { kind: "user"; name: string; args?: Ty[] }
  | { kind: "fn"; params: Ty[]; result: Ty }
  | { kind: "unknown" };

export interface RawParam {
  name: string;
  type: Ty;
}

export interface RawFunction {
  name: string;
  typeParams: string[];
  params: RawParam[];
  returnTy: Ty;
  requires: string[];
  ensures: string[];
  contract: string[];
}

export interface RawModule {
  functions: RawFunction[];
}

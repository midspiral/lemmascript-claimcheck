// Turn each `//@ contract`-carrying function into a claimcheck claim:
//   requirement = the contract (natural language)
//   lemmaName   = the function name
//   dafnyCode   = a synthesized contract block (signature + requires + ensures)
// A contract with no requires/ensures has nothing formal behind it → a gap.
import type { RawModule, RawFunction, Ty } from "./ir.js";

export interface SpecView {
  signature: string;
  requires: string[];
  ensures: string[];
}

export interface BackedClaim {
  fn: RawFunction;
  requirement: string;
  spec: SpecView;
  dafnyCode: string;
}

export interface Gap {
  specId: string;
  requirement: string;
  reason: string;
}

export function formatTy(ty: Ty): string {
  switch (ty.kind) {
    case "bool": return "bool";
    case "nat": return "nat";
    case "int": return "int";
    case "real": return "real";
    case "string": return "string";
    case "void": return "void";
    case "null": return "null";
    case "unknown": return "unknown";
    case "array": return `seq<${formatTy(ty.elem)}>`;
    case "tuple": return `(${ty.elems.map(formatTy).join(", ")})`;
    case "map": return `map<${formatTy(ty.key)}, ${formatTy(ty.value)}>`;
    case "set": return `set<${formatTy(ty.elem)}>`;
    case "optional": return `Option<${formatTy(ty.inner)}>`;
    case "nullish": return `Nullish<${formatTy(ty.inner)}>`;
    case "user": return ty.args?.length ? `${ty.name}<${ty.args.map(formatTy).join(", ")}>` : ty.name;
    case "fn": return `(${ty.params.map(formatTy).join(", ")}) -> ${formatTy(ty.result)}`;
  }
}

export function renderSig(fn: RawFunction): string {
  const tp = fn.typeParams.length ? `<${fn.typeParams.join(", ")}>` : "";
  const params = fn.params.map((p) => `${p.name}: ${formatTy(p.type)}`).join(", ");
  return `${fn.name}${tp}(${params}): ${formatTy(fn.returnTy)}`;
}

/** The formal side fed to claimcheck — a Dafny-ish block built from the IR.
 *  LemmaScript spec syntax is near-identical to Dafny, so claimcheck's
 *  informalizer reads it directly; `\result` denotes the return value. */
export function synthContract(fn: RawFunction): string {
  const lines = [`function ${renderSig(fn)}`];
  for (const r of fn.requires) lines.push(`  requires ${r}`);
  for (const e of fn.ensures) lines.push(`  ensures ${e}`);
  return lines.join("\n");
}

export function collectClaims(mod: RawModule): { backed: BackedClaim[]; gaps: Gap[] } {
  const backed: BackedClaim[] = [];
  const gaps: Gap[] = [];
  for (const fn of mod.functions) {
    const contract = fn.contract ?? [];
    if (contract.length === 0) continue;
    const requirement = contract.join(" ");
    if (fn.requires.length === 0 && fn.ensures.length === 0) {
      gaps.push({
        specId: fn.name,
        requirement,
        reason: "//@ contract present but no //@ requires/ensures to back it",
      });
      continue;
    }
    backed.push({
      fn,
      requirement,
      spec: { signature: renderSig(fn), requires: fn.requires, ensures: fn.ensures },
      dafnyCode: synthContract(fn),
    });
  }
  return { backed, gaps };
}

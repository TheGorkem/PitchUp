// finalize-matches/index.ts'deki Deno.serve handler'ını yakalayıp doğrudan çağırır (Edge runtime gerekmez).
let handler: ((r: Request) => Promise<Response>) | undefined;
// deno-lint-ignore no-explicit-any
(Deno as any).serve = (h: (r: Request) => Promise<Response>) => {
  handler = h;
  return {};
};
await import('../functions/finalize-matches/index.ts');
const res = await handler!(new Request('http://local/finalize-matches', { method: 'POST' }));
console.log(res.status, await res.text());

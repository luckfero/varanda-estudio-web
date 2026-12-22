/* `import x from "./folha.css?url"` (ver `app/paginas-internas.tsx`): o Vite
   grava a folha processada com hash no nome e devolve só o endereço. */
declare module "*.css?url" {
  const endereco: string;
  export default endereco;
}

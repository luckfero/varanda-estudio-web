import Home from "../home/home";
import { metadadosDe } from "../raiz";

export const metadata = metadadosDe("pt", "home");

export default function Inicio() {
  return <Home locale="pt" />;
}

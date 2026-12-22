import Home from "../../home/home";
import { metadadosDe } from "../../raiz";

export const metadata = metadadosDe("es", "home");

export default function Inicio() {
  return <Home locale="es" />;
}

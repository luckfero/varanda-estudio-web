import Home from "../../home/home";
import { metadadosDe } from "../../raiz";

export const metadata = metadadosDe("en", "home");

export default function HomeEn() {
  return <Home locale="en" />;
}

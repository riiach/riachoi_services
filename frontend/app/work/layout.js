import "./work.css";
import LandingHeader from "../../components/layout/LandingHeader";
import Footer from "../../components/layout/Footer";
export default function WorkLayout({children}) {
  return <div className="work-editorial"><LandingHeader activePage="/work" />{children}<Footer plain /></div>;
}

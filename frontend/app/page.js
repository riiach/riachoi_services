import Home from "./home-page";
import { pageMetadata, siteTitle, siteDescription } from "../lib/seo";

export const metadata = pageMetadata("/", siteTitle, siteDescription);

export default Home;

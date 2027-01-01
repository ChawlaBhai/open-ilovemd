import { constructMetadata } from "@/lib/seo";
import HomeClient from "./HomeClient";

export const metadata = constructMetadata({ canonical: "/" });

export default function HomePage() {
  return <HomeClient />;
}

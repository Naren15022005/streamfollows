import { HomeAccess } from "@/components/home-access";
import { MobileIntro } from "@/components/mobile-intro";

export default function Home() {
  return (
    <>
      <h1 className="sr-only">Stream Follows: crea, comparte y crece con gente real</h1>
      <div id="home-access">
        <HomeAccess />
      </div>
      <MobileIntro />
    </>
  );
}

import { Loader, Nav, SmoothScroll } from "@/components/landing/Chrome";
import { Closing } from "@/components/landing/Sections";
import { Hero, NewWay, OldWay, Vortex } from "@/components/landing/Story";

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <Loader />
      <Nav />
      <main>
        <Hero />
        <Vortex />
        <OldWay />
        <NewWay />
      </main>
      <Closing />
    </>
  );
}

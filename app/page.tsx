import { Loader, Nav, SmoothScroll } from "@/components/landing/Chrome";
import { Agents, Closing, Compare, Traps } from "@/components/landing/Sections";
import { Hero, NewWay, OldWay, Savings, Vortex } from "@/components/landing/Story";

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
        <Savings />
        <Traps />
        <Agents />
        <Compare />
      </main>
      <Closing />
    </>
  );
}

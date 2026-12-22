import { Suspense } from "react";
import { getStatePages } from "@/lib/public-state-pages";
import { NavbarClient } from "./navbar-client";

async function NavbarWithPages() {
  return <NavbarClient statePages={await getStatePages()} />;
}

export function Navbar() {
  return (
    <Suspense fallback={<NavbarClient statePages={null} />}>
      <NavbarWithPages />
    </Suspense>
  );
}

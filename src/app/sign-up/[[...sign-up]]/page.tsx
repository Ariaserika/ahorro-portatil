import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";

export default function Page() {
  return (
    <div className="flex flex-1 items-center justify-center py-12">
      <Suspense>
        <SignUp />
      </Suspense>
    </div>
  );
}

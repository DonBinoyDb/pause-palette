"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export default function FooterNewsletter() {
  // Autofill extensions can insert buttons next to email inputs before hydration.
  const showControls = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  return (
    <div className="flex min-h-[38px] items-center border border-gray-300 p-2">
      {showControls && (
        <>
          <input
            type="email"
            placeholder="Enter Email Address"
            className="bg-transparent outline-none text-sm w-full italic text-gray-400 placeholder-gray-400 px-2"
          />
          <button type="button" className="text-sm text-gray-600 hover:text-gray-900 transition-colors shrink-0 px-2">
            Subscribe
          </button>
        </>
      )}
    </div>
  );
}

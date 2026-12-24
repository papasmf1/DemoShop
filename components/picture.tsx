"use client";
import Image from "next/image";
import { useState } from "react";
export function Picture({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="picture">
      <Image
        unoptimized
        src={failed || !src ? "/images/default.svg" : src}
        alt=""
        width={500}
        height={330}
        onError={() => setFailed(true)}
      />
    </div>
  );
}

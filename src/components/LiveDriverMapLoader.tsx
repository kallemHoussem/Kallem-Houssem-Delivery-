"use client";

import dynamic from "next/dynamic";

const LiveDriverMap = dynamic(() => import("./LiveDriverMap"), { ssr: false });

export default LiveDriverMap;

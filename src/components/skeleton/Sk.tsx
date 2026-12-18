import type { CSSProperties } from "react";
import "./skeleton.css";

type SkProps = {
  /** Width as a CSS length or percentage; defaults to the full width. */
  w?: number | string;
  /** Height as a CSS length; defaults to one text line. */
  h?: number | string;
  className?: string;
  style?: CSSProperties;
};

/** One shimmering placeholder block. */
export function Sk({ w, h, className = "", style }: SkProps) {
  return <span aria-hidden="true" className={`sk ${h === undefined && !className.includes("sk-fill") ? "sk-line " : ""}${className}`} style={{ width: w, height: h, ...style }} />;
}

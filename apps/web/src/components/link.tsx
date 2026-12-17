import NextLink from "next/link";
import type { ComponentProps } from "react";

/** Enlace sin precarga: las listas disparaban decenas de peticiones. */
export default function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />;
}

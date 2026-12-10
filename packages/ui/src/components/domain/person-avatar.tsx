"use client"

import * as React from "react"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@workspace/ui/components/avatar"
import { Skeleton } from "@workspace/ui/components/skeleton"

export function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

/**
 * Avatar orang dengan foto opsional: skeleton selama foto dimuat, inisial bila tidak ada foto
 * atau gagal. Mencegah kedipan inisial → foto.
 */
export function PersonAvatar({
  name,
  src,
  ...props
}: React.ComponentProps<typeof Avatar> & { name: string; src?: string }) {
  const [status, setStatus] = React.useState(src ? "loading" : "error")
  return (
    <Avatar {...props}>
      {src && <AvatarImage src={src} alt="" onLoadingStatusChange={setStatus} />}
      <AvatarFallback>
        {status === "loading" ? (
          <Skeleton className="size-full rounded-full motion-reduce:animate-none" />
        ) : (
          initials(name)
        )}
      </AvatarFallback>
    </Avatar>
  )
}

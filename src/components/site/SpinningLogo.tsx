import spinning from "@/assets/4tv-spinning.mp4.asset.json";

export function SpinningLogo() {
  return <div className="relative w-40 shrink-0">
    <video src={spinning.url} autoPlay muted loop playsInline disablePictureInPicture preload="auto" aria-label="Spinning 4TV logo" className="pointer-events-none aspect-[2.09/1] w-full object-contain mix-blend-screen" />
  </div>;
}

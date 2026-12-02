import type { Metadata } from "next";
import ReviewSection from "../../components/ReviewSection";

export const metadata: Metadata = {
  title: "Ulasan & Rating — PokeMondo",
  description:
    "Berikan ulasan & rating anda untuk PokeMondo secara masa nyata — dilihat oleh semua pengunjung.",
};

export const dynamic = "force-static";

export default function Page() {
  return <ReviewSection />;
}

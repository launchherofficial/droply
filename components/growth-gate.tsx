"use client";
import Link from "next/link";

export default function GrowthGate({
  feature,
  description
}: {
  feature: string;
  description: string;
}) {
  return (
    <div className="relative min-h-[220px] rounded-panel overflow-hidden flex items-center justify-center">
      <div className="bg-white rounded-panel border border-droply-border p-8 text-center max-w-xs shadow-panel">
        <div className="w-11 h-11 rounded-full bg-droply-lightPink flex items-center justify-center mx-auto mb-3">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#F65B83" strokeWidth="2">
            <path d="M12 2 3 7v6c0 5 4 8.5 9 9 5-.5 9-4 9-9V7l-9-5Z" />
          </svg>
        </div>
        <p className="font-serif font-bold text-droply-espresso mb-1">{feature} is a Growth feature</p>
        <p className="text-droply-brown text-sm mb-4">{description}</p>
        <Link href="/pricing" className="block bg-droply-pink text-white font-semibold text-sm py-2.5 rounded-xl hover:bg-droply-pinkHover mb-2">
          Start your 2-day free Growth trial
        </Link>
        <p className="text-droply-muted text-xs">Full access for 2 days, no charge. Cancel anytime.</p>
      </div>
    </div>
  );
}

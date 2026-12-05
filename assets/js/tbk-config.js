/* The Book directory: public client config. The publishable key is safe to ship:
   it can only read the published_listings / published_deals / published_events views. */
window.TBK_CONFIG = {
  url: 'https://bszvbhgobarhurbzazvu.supabase.co',
  key: 'sb_publishable_NeTRcwmVPrmmivt29IcLDw_LPWi11jL',
  /* Edge functions. Leave null until deployed: claims then fall back to the Adventure Fuel lead inbox,
     and tracking is switched off. */
  claimFn: null,   // 'https://bszvbhgobarhurbzazvu.supabase.co/functions/v1/claim'
  trackFn: null    // 'https://bszvbhgobarhurbzazvu.supabase.co/functions/v1/track'
};

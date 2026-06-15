// ─────────────────────────────────────────────────────────────────────────────
// Spur customer support FAQ knowledge base.
//
// This constant is the sole data source for KnowledgeBaseService today.
// To extend: replace KnowledgeBaseService.getContext() with a DB lookup;
// this file becomes unused and can be deleted.
//
// Content is injected verbatim into the LLM system prompt after a clear
// separator. Keep formatting plain — no markdown that the model may reproduce
// in responses unnecessarily.
// ─────────────────────────────────────────────────────────────────────────────

export const FAQ_KNOWLEDGE = `
SHIPPING POLICY
Standard shipping: 5–7 business days. Free on orders over $50.
Express shipping: 2–3 business days. $12.99 flat rate.
Overnight shipping: Next business day (order by 2 PM ET). $24.99 flat rate.
International shipping: 10–21 business days. Rates vary by destination; shown at checkout.
Orders ship Monday–Friday, excluding US public holidays.
Once shipped, customers receive a tracking number by email.

RETURN AND REFUND POLICY
Items may be returned within 30 days of delivery.
Items must be unused, unwashed, and in original packaging with tags attached.
To start a return, visit returns.spur.com or contact support@spur.com.
Refunds are processed within 5–7 business days of receiving the returned item.
Original shipping charges are non-refundable unless the return is due to our error.
Final sale items and digital products are non-refundable and non-exchangeable.
Damaged or defective items: contact support within 7 days of delivery for a full replacement or refund.

SUPPORT HOURS
Monday–Friday: 9:00 AM – 6:00 PM ET
Saturday: 10:00 AM – 4:00 PM ET
Sunday and US public holidays: closed
Email: support@spur.com — responses within 1 business day
Live chat: available during support hours at spur.com/support
`.trim();

# Lean Canvas: Plan A (v0.1)

Based on 7 problem interviews (Tal, Yigal, Yael, Tsofit, Kenia, Ran, David), Dec 2026.
Status key: ✅ supported by interviews · ⚠️ weak/partial evidence · ❓ untested assumption.

**Concept:** Speaking-confidence practice for adults learning European Portuguese in Portugal.

---

## 1. Customer Segments

**Target:** Adult expats living in Portugal, mainly Hebrew speakers, at A2–B1, who must use Portuguese in daily life (health centre, school meetings, neighbours, work, officials). ✅

**Early adopters** (has the problem, knows it, is actively searching, has cobbled together a solution, will spend):
- Tsofit (B1): considering a private teacher, uses AI, wants to know "what is the barrier". Strongest.
- Ran: pays for teachers, apps and the course.
- Yigal (A2): paid for private lessons, then quit over price.
- Tal and Kenia: partial fit.
- Not a target: Yael (C1). Interview her about what worked.

Keep Portuguese speakers learning English (Rafael's interviews) as a separate canvas.

## 2. Problem (top 3)

1. **Freezing or getting embarrassed in real conversations.** The other person switches to English once they notice you are a foreigner. ✅ (6/7)
2. **Understanding fast, real-speed European Portuguese.** Comprehension is about 70–80%, and sounds blur. ✅ (Ran, David, Yigal, Tal)
3. **No feedback.** There is nobody to ask whether you were right, and learners can't tell alone. ✅ (Yigal, Kenia, David, Tal)

Secondary: courses are slow, grammar-heavy and one-size-fits-all ✅ · Duolingo is Brazilian Portuguese ✅ · the private-lesson price ⚠️.

**Existing alternatives:**
- Free state course (PLA)
- Duolingo, Drops and LingoClip
- Private teachers
- ChatGPT and AI exercises
- Friends, volleyball, dance, gym, neighbours
- Series, podcasts, vlogs
- Google Translate

## 3. Unique Value Proposition

**Draft:** "Practise the Portuguese you'll actually hear in Portugal, out loud, with instant feedback, before the real conversation happens." ❓

Alternatives to test:
- "Stop switching to English: rehearse real European Portuguese situations."
- "Portugal-only Portuguese, not Brazilian."

**High-level concept:** Duolingo's habit loop and a patient local friend, aimed at speaking, for European Portuguese.

## 4. Solution (top 3, mapped to problems)

| Problem | Solution hypothesis | Status |
|---|---|---|
| 1. Freezing | Situation-based missions (health centre, directions, café, shop, school meeting) with spoken rehearsal | ❓ Lessons 2, 5 and 6 are closest |
| 2. Real-speed listening | Native European Portuguese audio at normal and slow speed, with word highlighting | ❓ `audio` is `null` in all lesson JSON |
| 3. No feedback | Speak and get correction (AI, a human reviewer, or hybrid) | ❓ none yet |

## 5. Channels

- Hebrew-speaking expat communities in Portugal: Facebook and WhatsApp groups ❓
- Free state-course classmates and teachers (they are the pain point) ❓
- Referrals. Kenia offered introductions; the other interviewees said no or were not asked. ⚠️
- The four "yes, come back" interviewees are the first test group.

## 6. Revenue Streams

- Not validated. The free state course anchors the price near zero. ⚠️
- Only data points: Yigal about €60 a month before quitting over price; Ran's figure was unclear in the transcript; Kenia spent €0 plus a €5 used book.
- Hypotheses to test: a monthly subscription, a hybrid with a human reviewer at a higher price, or a one-off course. ❓

## 7. Cost Structure

- European Portuguese native audio (recording or voice talent)
- Speech and AI feedback costs, if used
- Human reviewers, if used
- Content production: lessons, caricatures, JSON/HTML pipeline
- Interviewing and community time

## 8. Key Metrics

| Stage | Metric |
|---|---|
| Problem | % of interviews with the same struggling moment (currently 6/7); % actively spending time or money |
| Solution | Test users completing a speaking mission; they return within 7 days |
| Revenue | Pre-orders or paid pilots; % who accept a price above €0 |
| Referral | Number of introductions each user makes |

## 9. Unfair Advantage

Not proven yet. Candidates, all ❓:
- European Portuguese specificity
- An interview-built, situation-based curriculum
- Dual-native bridging (Hebrew/English to Portuguese)

---

## Riskiest assumptions (test in this order)

1. **Willingness to pay.** Will anyone pay when the course is free and ChatGPT exists?
2. **Feedback source.** Do learners want AI, a human, or a hybrid? Kenia and Tsofit lean toward humans.
3. **Bridge language.** Is English acceptable for Hebrew speakers, or do they need Hebrew?
4. **Format.** Self-paced static lessons versus guided practice. Lesson 1 is a textbook-style dialogue in formal register, close to what interviewees complain about.

## Next experiments

1. Run a concierge test with the four "yes" interviewees. Give them one mission with real audio and a feedback loop, and measure whether they use it.
2. Offer a paid pilot, such as 4 weeks at a stated price, to test willingness to pay.
3. Record real European Portuguese audio for Lesson 1 and fill in the `audio` fields before building Lesson 8 or beyond.
4. Re-transcribe Ran and David, and add Kenia, Ran and David to the spreadsheet with money and time answered.
5. Update this canvas after each round.

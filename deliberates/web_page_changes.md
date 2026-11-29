# Chnages and Fixes - Web site

## Page 1: start

1. the upper most part is the one people see first. we want it to be more engaging. chnage the title to something like "How can we improve encoding? by using LLMs!". in one sentence - eplain that the goal is to reduce the bit-cost of easily predicted (unsurprising) words/chars.
2. with point 1: we nned a better animation to show the core idea: starting with the sentecne encoded "to be or not to be", showing an LLM predicting each work - and then those probs going to the range, and the decoding itself.
3. the next part should show an easy comparison of encoding "to be or not to be" -> one encoding by "regular" encoder, one by a pretrained LLM, and (the best) encoding by the shakespearian LLM.
4. at the bottom - a very short explanation of terminology: char, symbol and bit.
5. other than that - the start page should act like a landing page - engaging the landers to go and try the model. keep the "how it works" and "try it now" bottums - but make them more upstanding and clickable. the animation of 2 should be the main part people see.

## Page 2: encode

this page actually looks very good. a few chnages:

6. this two lines: "Type anything: a word, a sentence, a line of code. It's encoded as you type."
"Then pick another encoder below and watch the bits change." should be removed and we'll make it more interactive - a pop-up box directing the user to write something, then another one directing them to switch models.
7. the "Accents and emoji need a byte, word or GPT-2 encoder." should be a pop-up box only popping when people write those type of symbols.

## Page 3: compare

8. it looks good but to much text: the bottom-left part should shot only the interesting part that arn't shown in the page already: on which word/symbol/char each model "saved" the most? and the contra - which was the "hardest" to decode for each.
9. the "87 bits · 2.07 bits/char · 13 symbols" text under each model shold be bigger and with colors that indicate goodness of encoding. this is the part we want people to notice.
10. remove this text: " each word is tinted by the encoder that paid less for it" (only those words)

## Page 4: the encoders

11. this page looks too noisy. when we enter - only show families. when we choose a family - show the members. when we choose a member - minimize the 'family' box so the focus mover to the member.

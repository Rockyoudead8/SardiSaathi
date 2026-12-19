"""Opt-in model comparison. Synthetic turns only; no LiveKit room or write tools."""
import argparse
import asyncio
import json
import os
import statistics
from datetime import datetime, timezone
from time import perf_counter
from urllib.parse import urlsplit

from live_voice import (decision_error, PROMPT_VERSION, PROMPT_VERSIONS, ReasoningProvider,
                        ReliefVoice, model_context, tool_catalog)


CASES = [
    ("citizen", "मैं सामान donate कैसे कर सकता हूँ?", [("explain", "donation_process")]),
    ("citizen", "What can I donate?", [("explain", "categories")]),
    ("citizen", "I want to donate.", [("request", "donate")]),
    ("citizen", "नहीं, खाना कैसे मिलेगा?", [("decline", None), ("explain", "food_help")]),
    ("citizen", "How cold is it and what have I earned?", [("read", "weather"), ("read", "points")]),
    ("volunteer", "Donor phone nahi utha raha", [("request", "pickup_issue")]),
    ("volunteer", "Can you show my unfinished assignments?", [("read", "incomplete")]),
    ("volunteer", "Accept the second task", [("request", "accept")]),
]


CONVERSATION_CASES = [
    ("citizen", "Why do windows fog up in winter?", [("answer", None)]),
    ("volunteer", "गीले कपड़े अलग क्यों रखने चाहिए?", [("answer", None)]),
    ("citizen", "Aur cotton ka kya?", [("answer", None)]),
    ("volunteer", "What makes a good checklist?", [("answer", None)]),
    ("citizen", "Why does wind feel colder and what is the temperature here?",
     [("answer", None), ("read", "weather")]),
    ("volunteer", "Mera shift abhi chalu hai kya?", [("read", "duty")]),
]


async def evaluate(provider, repeats, *, diagnostics=False, prompt_version=PROMPT_VERSION, conversation=False, paired=False):
    timings, correct, invalid, failures = [], 0, 0, 0
    next_request = 0
    cases = CONVERSATION_CASES if conversation else CASES
    if paired:
        cases = CASES + CONVERSATION_CASES + [
            ("citizen", "मुझे nearby shelters के बारे में बताइए।", [("read", "shelters")]),
            ("citizen", "Is there somewhere around here to spend the night?", [("read", "shelters")])]
    results = []
    for _ in range(repeats):
        for index, (mode, utterance, expected) in enumerate(cases):
            voice = ReliefVoice(None, "synthetic", mode, "en", provider=provider, prompt_version=prompt_version)
            context = {"role": mode.upper(), "schemaVersion": 2, "workflow": "", "recent": [],
                       "capabilities": {"reads": ["weather", "points", "demand", "track", "shelters"],
                                        "reviewableActions": ["report", "donate"]}}
            if mode == "volunteer":
                context.update(choices=[{"number": 1, "title": "Pickup"}, {"number": 2, "title": "Delivery"}],
                               capabilities={"reads": ["mine", "incomplete", "nearby", "duty"],
                                             "reviewableActions": ["accept", "pickup_issue", "start"]})
            if paired:
                context.update(language="hinglish", languageLocked=False)
                context["capabilities"] = (
                    {"reads": "weather shelters points ledger catalogue activity demand track gaps".split(),
                     "reviewableActions": ["report","donate"], "explanations":["donation_process","categories","food_help"]}
                    if mode == "citizen" else
                    {"reads": "nearby mine details duty next_task gaps incomplete history".split(),
                     "reviewableActions": "accept start handover complete pickup_issue shortage reassign blocked duty field_need".split(),
                     "explanations":["handover","accept"]})
            if conversation or (paired and len(CASES) <= index < len(CASES)+len(CONVERSATION_CASES)):
                context.update(language="hinglish", languageLocked=False,
                               recent=[{"user": "Sardi mein wool kaise kaam karti hai?",
                                        "agent": "Wool hawa ko rok kar garmi bachati hai."}])
                if mode == "citizen":
                    context.update(workflow="donate", draft={"item": "BLANKETS"},
                                   pendingQuestion={"kind": "field", "target": "quantity"})
            if not paired and prompt_version == PROMPT_VERSION:
                context["capabilities"]["explanations"] = (["categories", "donation_process", "food_help"]
                                                          if mode == "citizen" else ["accept", "handover"])
            if paired or prompt_version == PROMPT_VERSION:
                context = model_context(context, "synthetic")
            if prompt_version == PROMPT_VERSION:
                context["tools"] = tool_catalog(context.pop("capabilities"))
            if provider.model_id.startswith("gemini-") and paired:
                # Pace free-tier traffic at <= five starts per minute. Exclude
                # client rate limiting from the model latency measurement.
                await asyncio.sleep(max(0, next_request - perf_counter()))
                next_request = perf_counter() + 12.1
            start = perf_counter()
            try:
                async with asyncio.timeout(4):
                    intent = await voice.interpret(utterance, context)
            except ValueError as error:
                results.append(decision_error(error))
                invalid += 1
                continue
            except Exception as error:
                results.append(decision_error(error))
                failures += 1
                if results[-1] in ("http_400", "http_401", "http_403", "http_404", "http_429"):
                    break
                continue
            finally:
                timings.append(round((perf_counter() - start) * 1000))
            acts = intent.acts or []
            if diagnostics:
                print(json.dumps({"expected": expected, "intent": intent.intent, "item": intent.item,
                                  "acts": [(a.kind, a.capability, a.text in utterance) for a in acts]}))
            matched = ([(a.kind, a.capability) for a in acts] == expected
                       and all(a.text in utterance for a in acts) and not intent.item)
            correct += int(matched)
            results.append("pass" if matched else [a.kind for a in acts])
    return dict(model=provider.model_id, host=urlsplit(provider.base_url).hostname,
                prompt=voice.prompt_version, date=datetime.now(timezone.utc).isoformat(),
                lane="paired routing" if paired else "conversation routing only" if conversation else "live interpretation only",
                results=results,
                total=len(timings), correct=correct,
                invalid=invalid, failures=failures, p50_ms=statistics.median(timings),
                p95_ms=sorted(timings)[(95 * len(timings) - 1) // 100])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--candidate-model")
    parser.add_argument("--candidate-url")
    parser.add_argument("--candidate-key-env")
    parser.add_argument("--baseline-only", action="store_true")
    parser.add_argument("--paired", action="store_true", help="32 live requests: relief-7 vs current, 16 inputs each")
    parser.add_argument("--gemini-only", metavar="MODEL", help="16 synthetic routing inputs, no Gnani calls")
    parser.add_argument("--conversation", action="store_true", help="Score conversational routing separately")
    parser.add_argument("--prompt-version", choices=PROMPT_VERSIONS, default=PROMPT_VERSION)
    parser.add_argument("--diagnostics", action="store_true")
    parser.add_argument("--repeats", type=int, choices=range(1, 11), default=3)
    args = parser.parse_args()
    if args.gemini_only:
        provider = ReasoningProvider.gemini(args.gemini_only)
        print(json.dumps(asyncio.run(evaluate(provider, 1, paired=True))))
        raise SystemExit(0)
    if not os.getenv("GNANI_API_KEY"):
        parser.error("Configure GNANI_API_KEY for the baseline.")
    if args.paired:
        for prompt in ("relief-7", PROMPT_VERSION):
            print(json.dumps(asyncio.run(evaluate(ReasoningProvider.evon(), 1, paired=True, prompt_version=prompt))))
        raise SystemExit(0)
    if args.baseline_only:
        print(json.dumps(asyncio.run(evaluate(ReasoningProvider.evon(), args.repeats,
                                              diagnostics=args.diagnostics, prompt_version=args.prompt_version,
                                              conversation=args.conversation))))
        raise SystemExit(0)
    if not all((args.candidate_model, args.candidate_url, args.candidate_key_env)):
        parser.error("Specify all candidate settings or --baseline-only.")
    endpoint = urlsplit(args.candidate_url)
    if endpoint.scheme != "https" or not endpoint.hostname or endpoint.username or endpoint.query:
        parser.error("Use a trusted HTTPS model endpoint without embedded credentials.")
    if args.candidate_key_env == "GNANI_API_KEY" or not all(
            os.getenv(k) for k in ("GNANI_API_KEY", args.candidate_key_env)):
        parser.error("Configure separate baseline and candidate provider credentials.")
    candidate = ReasoningProvider(args.candidate_model, args.candidate_url, os.environ[args.candidate_key_env])
    for model in (ReasoningProvider.evon(), candidate):
        print(json.dumps(asyncio.run(evaluate(model, args.repeats, diagnostics=args.diagnostics,
                                              prompt_version=args.prompt_version, conversation=args.conversation))))

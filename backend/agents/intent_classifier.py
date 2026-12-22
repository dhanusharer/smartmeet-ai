import re
from typing import Tuple


class IntentClassifier:
    """Stage 1: Sentence Intent Classifier Engine.
    Classifies each sentence/clause into exactly ONE intent:
    'Action', 'Decision', 'Risk', 'Completed', 'Discussion', 'Question', or 'Information'.
    """

    @staticmethod
    def classify(clause: str) -> Tuple[str, float]:
        c_lower = clause.lower().strip()

        if not c_lower or len(c_lower) < 5:
            return "Information", 0.50

        # 1. QUESTION INTENT
        if '?' in clause or c_lower.startswith((
            'what ', 'how ', 'why ', 'can we ', 'could you ', 'is there ', 'are we ',
            'should we ', 'do we ', 'did we ', 'when will '
        )):
            # Direct polite requests like "Can you finish the Login UI by Friday?" are Actions!
            if re.search(r'^(?:can|could|would) you\s+(?:please\s+)?(?:finish|prepare|update|fix|deploy|build|verify|send|schedule|review|complete|improve|create|run|test|configure|write|check)\b', c_lower):
                return "Action", 0.93
            return "Question", 0.95

        # 2. GREETINGS & META-DISCUSSION INTENT (Strictly Filter Out Meta Intros & Agendas)
        greetings = [
            'good morning', 'good afternoon', 'good evening', 'hello everyone', 'hello team',
            'hi everyone', 'hi team', 'welcome team', 'welcome everyone', "let's go around",
            "let's go through", 'agenda for today', 'how is everyone', 'thanks everyone',
            'thank you everyone', 'sounds good', 'see you all', 'have a great day',
            'my name is', "let's review", "let's check", "let's lock in", "let's start",
            "let's kick off", "let's dive in"
        ]
        if any(g in c_lower for g in greetings):
            # Unless the clause also embeds an explicit assignment
            if not re.search(r'\b(?:by (?:monday|tuesday|wednesday|thursday|friday|tomorrow)|please (?:finish|improve|prepare|verify|deploy|fix|configure))\b', c_lower):
                return "Discussion", 0.95

        # 3. STATUS UPDATES & EXPLORATORY STATEMENTS
        status_updates = [
            "i'm investigating", 'investigating a', 'currently working on', 'we are exploring',
            'experimenting with', 'currently testing', 'i am testing', 'biggest goals are',
            'looking into', 'major milestone', "that's encouraging"
        ]
        if any(su in c_lower for su in status_updates):
            if not re.search(r'\b(?:by (?:monday|tuesday|wednesday|thursday|friday|tomorrow)|will |i\'ll )\b', c_lower):
                return "Information", 0.90

        # 4. DECISION INTENT
        decision_patterns = [
            r'\bno new features\b', r'\bfreeze (?:new )?features\b', r'\bfocus on stability\b',
            r'\bprioritis(?:e|ing)\b', r'\bprioritiz(?:e|ing)\b', r'\bhighest priorit(?:y|ies)\b',
            r'\bwe decided\b', r'\bdecided to\b', r'\bagreed (?:on|to)\b', r'\bplan is to\b',
            r'\bunanimously agreed\b', r'\bwe will adopt\b', r'\bapproved (?:the|to|moving|using)\b',
            r'\bpostpone (?:the )?(?:launch|release|deployment)\b', r'\bgo with\b', r'\bstandardize on\b'
        ]
        if any(re.search(pat, c_lower) for pat in decision_patterns):
            if not re.search(r'^\s*[a-z][a-z0-9]{1,18}\s*,\s*(?:please\s+)?(?:finish|implement|prepare|attend|run|verify|improve|configure|build|fix|deploy|update|create)\b', c_lower):
                return "Decision", 0.94

        # 5. COMPLETED MILESTONES INTENT
        future_aux = [
            'will ', "i'll", 'gonna', 'going to', 'need to', 'must ', 'should ', 'plan to',
            'please ', 'by monday', 'by tuesday', 'by wednesday', 'by thursday', 'by friday',
            'by tomorrow', 'before tuesday', 'before friday', 'next week'
        ]
        has_future = any(fa in c_lower for fa in future_aux)

        completed_patterns = [
            r'\bcompleted\b', r'\bimplemented\b', r'\bmigrated\b', r'\bimproved from\b',
            r'\bfinished\b', r'\bperforming much better\b', r'\bachieved\b', r'\breached \d+%\b',
            r'\bis complete\b', r'\bis fully integrated\b', r'\bshipped\b', r'\blaunched\b',
            r'\btrained with\b', r'\bdeployed to\b', r'\bdropped by\b'
        ]
        if any(re.search(pat, c_lower) for pat in completed_patterns) and not has_future:
            return "Completed", 0.93

        # 6. RISK / BLOCKER INTENT
        risk_patterns = [
            r'\bmisclassif(?:ies|ied|ication)\b', r'\breduces throughput\b', r'\blimited (?:automated )?test\b',
            r'\bpoor performance\b', r'\black of\b', r'\bbugs?\b', r'\bblockers?\b', r'\bblocking\b',
            r'\bblocked\b', r'\bissue we discovered\b', r'\bmemory spikes?\b', r'\bhigh memory\b',
            r'\breplication latency\b', r'\bcausing (?:extraction |api |checkout )?(?:errors?|timeouts?)\b',
            r'\bconcerns?\b', r'\bbottlenecks?\b', r'\bdelay(?:ed|ing|s)?\b', r'\bexhaustion\b',
            r'\boutages?\b', r'\bfailing\b', r'\btimeouts?\b', r'\bvulnerabilit(?:y|ies)\b',
            r'\bregressions?\b', r'\boverloaded\b', r'\brisks?\b', r'\bfailover\b', r'\broot cause\b'
        ]
        if any(re.search(pat, c_lower) for pat in risk_patterns) and not has_future:
            return "Risk", 0.92

        # 7. ACTION INTENT (Explicit Future Directives & Tasks)
        action_patterns = [
            r'\bmeasure\b', r'\bverify\b', r'\bconfigure\b', r'\bfinish\b', r'\bimprove\b',
            r'\bconduct\b', r'\bprepare\b', r'\battend\b', r'\bimplement\b', r'\bintegrat(?:e|ion)\b',
            r'\bdeploy\b', r'\btest\b', r'\bresolve\b', r'\bfix\b', r'\bupdate\b', r'\bsubmit\b',
            r'\bevaluate\b', r'\brun\b', r'\badd\b', r'\bnotify\b', r'\breduce\b', r'\bbuild\b',
            r'\bcreate\b', r'\bdesign\b', r'\boptimize\b', r'\baudit\b', r'\bschedule\b',
            r'\bdocument\b', r'\brefactor\b', r'\binvestigate\b', r'\breview\b', r'\bsend\b',
            r'\bmigrate\b', r'\bpublish\b', r'\bcoordinate\b', r'\bdeliver\b', r'\bdraft\b',
            r'\bwill\b', r'\bgonna\b', r'\bgoing to\b', r'\bneed to\b', r'\bmust\b', r'\bshould\b',
            r'\bby (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|next week|eod|eow)\b'
        ]

        if any(re.search(pat, c_lower) for pat in action_patterns):
            return "Action", 0.91

        # 8. DEFAULT INFORMATION
        return "Information", 0.60

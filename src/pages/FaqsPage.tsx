import { useEffect, useState } from "react";
import Header from "../components/Header";
import chevronDown from "../images/figma/faqs/chevron.svg";
import coverSystem from "../images/figma/faqs/cover_system.png";
import coverShares from "../images/figma/faqs/cover_shares.png";
import coverTrade from "../images/figma/faqs/cover_trade.png";
import coverCitations from "../images/figma/faqs/cover_citations.png";
import coverPreprint from "../images/figma/faqs/cover_preprint.png";
import coverReplication from "../images/figma/faqs/cover_replication.png";
import coverAdvantages from "../images/figma/faqs/cover_advantages.png";
import coverReviewComments from "../images/figma/faqs/cover_review_comments.png";
import coverSharePayout from "../images/figma/faqs/cover_share_payout.png";
import coverReviewerIncentives from "../images/figma/faqs/cover_reviewer_incentives.png";
import coverEntities from "../images/figma/faqs/cover_entities.png";
import coverReviewPrice from "../images/figma/faqs/cover_review_price.png";
import coverLowOffer from "../images/figma/faqs/cover_low_offer.png";
import coverWhatIsLiberata from "../images/figma/faqs/cover_what_is_liberata.png";
import coverWhoCanJoin from "../images/figma/faqs/cover_who_can_join.png";
import coverIsItFreeToUse from "../images/figma/faqs/cover_is_it_free_to_use.png";
import coverHowDoesPeerReviewWork from "../images/figma/faqs/cover_how_does_peer_review_work.png";
import "../App.css";
import "./FaqsPage.css";

type Faq = {
  question: string;
  answer: string;
  // Answers that are also filmed: the image is a still from the video, used as
  // its poster until the video itself loads. `video` is the source URL.
  poster?: string;
  video?: string;
};

// Videos are large, so they're served from Cloudflare R2 rather than bundled.
// The three filmed answers are the clips that used to run on the overview
// page; each still is a frame from its own video, used as the poster. Note
// the R2 object names use "_" where the old S3 keys used "+".
const VIDEO_BASE = "https://pub-c93f131df06d44f88212bf9bdb396d2c.r2.dev/";
const FAQS: Faq[] = [
  {
    question: "What is Liberata?",
    answer:
      "Liberata is an open access academic publishing platform that uses game theory to align incentives between academic stakeholders, and graph theory to measure the impact, behavior, and health of academic entities. It replaces authorship positions with contribution shares so that all academic contributors are rewarded fairly. Watch to learn more.",
    poster: coverWhatIsLiberata,
    video: `${VIDEO_BASE}AP-16_final.mp4`,
  },
  {
    question: "How does peer review work?",
    answer:
      "Peer review happens through Liberata's academic marketplaces. Authors trade shares in their work, which represent credit on their article, to other academics in exchange for peer review and replication services. Because reviewers own shares in the work they review, they are incentivized to make it genuinely better, not just to get the job done. Watch to learn more.",
    poster: coverHowDoesPeerReviewWork,
    video: `${VIDEO_BASE}AP-19_final.mp4`,
  },
  {
    question: "Who can join?",
    answer:
      "Any researcher can join Liberata with an institutional email, including from private research labs or companies. Researchers with an ORCID iD are verified automatically. Without an ORCID iD, the affiliated institution may need to be verified first. Watch to learn more.",
    poster: coverWhoCanJoin,
    video: `${VIDEO_BASE}AP-17_final.mp4`,
  },
  {
    question: "Is it free to use?",
    answer:
      "Yes. Liberata monetizes its academic metrics suite so that the academic literature remains free to read and publish for everyone, with no publishing fees and no subscription fees. Watch to learn more.",
    poster: coverIsItFreeToUse,
    video: `${VIDEO_BASE}AP-18_final.mp4`,
  },
  {
    question: "Are contribution shares financial assets?",
    answer:
      "No. Contribution shares are not tradable and do not generate profit or ownership. They measure intellectual participation. Watch to learn more.",
    poster: coverShares,
    video: `${VIDEO_BASE}IM-01_final.mp4`,
  },
  {
    question: "Can I trade my shares on articles?",
    answer:
      "Only in specific cases: between authors and peer reviewers, or between authors and replicators, as first-hand trades from the original owners. Watch to learn more.",
    poster: coverTrade,
    video: `${VIDEO_BASE}IM-03_final.mp4`,
  },
  {
    question: "What are relative citations?",
    answer:
      "Citations weighted by how many references the citing article has, so every article mints one total unit of citation, split evenly across its bibliography. Watch to learn more.",
    poster: coverCitations,
    video: `${VIDEO_BASE}SM-01_final.mp4`,
  },
  {
    question: "Are articles on Liberata considered preprints?",
    answer:
      "Yes. Articles on Liberata start as preprints, and authors can optionally send them through peer review and replication on the same platform. Watch to learn more.",
    poster: coverPreprint,
    video: `${VIDEO_BASE}AP-01_final.mp4`,
  },
  {
    question: "Do readers have access to replication results?",
    answer:
      "Yes. Completed replication reports, including the replicator's identity and contribution shares, are appended directly to the original article for readers to review. Watch to learn more.",
    poster: coverReplication,
    video: `${VIDEO_BASE}AP-11_final.mp4`,
  },
  {
    question: "What are the advantages of Liberata over other preprint systems?",
    answer:
      "Like other preprint platforms, Liberata lets authors share work before formal publication, but it also lets them pay for peer review and replication through its academic marketplaces to reach a status equivalent to publication in a diamond open access journal, with no editor or altruism required. Because quality controllers earn shares whose value depends on the work's ongoing impact, they are incentivized to make it more impactful, unlike traditional peer review. Watch to learn more.",
    poster: coverAdvantages,
    video: `${VIDEO_BASE}AP-02_final.mp4`,
  },
  {
    question: "Do readers have access to the peer review comments?",
    answer:
      "Yes. Every round of peer review, including the comments, the author's responses, and the updated article, is publicly viewable, along with each reviewer's anonymized credentials and shares paid, and a status indicator showing whether they accepted, requested revisions, or rejected the work. Watch to learn more.",
    poster: coverReviewComments,
    video: `${VIDEO_BASE}AP-10_final.mp4`,
  },
  {
    question: "When do peer reviewers actually get their shares?",
    answer:
      "Shares are paid out when peer review ends, in full to reviewers who accept the article, and to rejecting reviewers only if it is later retracted. Watch to learn more.",
    poster: coverSharePayout,
    video: `${VIDEO_BASE}IM-08_final.mp4`,
  },
  {
    question: "What prevents peer reviewers from going easy on every paper to collect shares as fast as possible?",
    answer:
      "Because a reviewer's Academic Capital depends on how well the paper performs, rushing through reviews hurts their own payoff. Retractions, a public reliability rating, and reader-voted comment helpfulness further penalize rubber-stamping or unhelpful reviews. Watch to learn more.",
    poster: coverReviewerIncentives,
    video: `${VIDEO_BASE}IM-10_final.mp4`,
  },
  {
    question: "What entities do Liberata's metrics apply to?",
    answer:
      "An entity is any set of contribution shares on papers, such as a person, institution, academic field, publication, region, cohort, or time period. Most of Liberata's metrics, including those for impact, diversification, and risk, extend naturally to all entities. Watch to learn more.",
    poster: coverEntities,
    video: `${VIDEO_BASE}SM-04_final.mp4`,
  },
  {
    question: "Who decides the price for peer reviews and replications?",
    answer:
      "The author and the quality controller decide the price between themselves, so it reflects the value and opportunity cost of making the work more validated and trustworthy. No editor matches reviewers or replicators to manuscripts, and no altruism is required. Watch to learn more.",
    poster: coverReviewPrice,
    video: `${VIDEO_BASE}IM-05_final.mp4`,
  },
  {
    question: "What happens if an author offers too few shares for peer review or replication?",
    answer:
      "Market mechanics correct this in two ways: authors can edit a solicitation, including the shares offered, before any peer reviewers or replicators are confirmed, and peer reviewers and replicators can counteroffer with a different price. Watch to learn more.",
    poster: coverLowOffer,
    video: `${VIDEO_BASE}IM-06_final.mp4`,
  },
];


// Thematic categories, in natural learning order. Each entry lists its
// questions by their existing titles, so every FAQ keeps its own answer,
// poster, and video. A category with no published FAQs yet (currently
// Sustainability & Scalability) is left out of the page and the rail until
// its first question is added here.
type FaqCategory = {
  id: string;
  title: string;
  questions: string[];
};

const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: "faq-access-publishing",
    title: "Access & Publishing",
    questions: [
      "What is Liberata?",
      "Who can join?",
      "Is it free to use?",
      "Are articles on Liberata considered preprints?",
      "What are the advantages of Liberata over other preprint systems?",
      "How does peer review work?",
      "Do readers have access to the peer review comments?",
      "Do readers have access to replication results?",
    ],
  },
  {
    id: "faq-incentive-mechanisms",
    title: "Incentive Mechanisms",
    questions: [
      "Are contribution shares financial assets?",
      "Can I trade my shares on articles?",
      "Who decides the price for peer reviews and replications?",
      "What happens if an author offers too few shares for peer review or replication?",
      "When do peer reviewers actually get their shares?",
      "What prevents peer reviewers from going easy on every paper to collect shares as fast as possible?",
    ],
  },
  {
    id: "faq-scientometrics",
    title: "Scientometrics",
    questions: [
      "What are relative citations?",
      "What entities do Liberata's metrics apply to?",
    ],
  },
  {
    id: "faq-sustainability-scalability",
    title: "Sustainability & Scalability",
    questions: [],
  },
];

const FAQ_BY_QUESTION = new Map(FAQS.map((faq) => [faq.question, faq]));

const VISIBLE_CATEGORIES = FAQ_CATEGORIES.map((category) => ({
  ...category,
  faqs: category.questions.map((question) => {
    const faq = FAQ_BY_QUESTION.get(question);
    if (!faq) throw new Error(`FAQ category "${category.title}" lists an unknown question: ${question}`);
    return faq;
  }),
})).filter((category) => category.faqs.length > 0);

// Until a video URL exists the still stands in for it, so the row still shows
// what the answer looks like rather than an empty player.
function AnswerMedia({ faq }: { faq: Faq }) {
  if (faq.video) {
    return <video className="Faqs-video" src={faq.video} poster={faq.poster} controls preload="none" />;
  }
  return <img className="Faqs-video" src={faq.poster} alt={`${faq.question} — video coming soon`} />;
}

function FaqRow({ faq, open, onToggle }: { faq: Faq; open: boolean; onToggle: () => void }) {
  return (
    <div className={`Faqs-row${open ? " is-open" : ""}`}>
      <button type="button" className="Faqs-question" onClick={onToggle} aria-expanded={open}>
        <span>{faq.question}</span>
        <img className="Faqs-chevron" src={chevronDown} alt="" />
      </button>
      {open && (
        <div className="Faqs-answer">
          <p>{faq.answer}</p>
          {faq.poster && <AnswerMedia faq={faq} />}
        </div>
      )}
    </div>
  );
}

function FaqsPage() {
  // Keyed by question text so regrouping or reordering never changes which row is open.
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);

  useEffect(() => {
    const sections = [
      { sectionId: "the-liberata-system", navId: "system-nav" },
      { sectionId: "faq", navId: "faq-nav" },
      ...VISIBLE_CATEGORIES.map((category) => ({
        sectionId: category.id,
        navId: `${category.id}-nav`,
      })),
    ];

    // The active rail link is the last section whose top has scrolled past a
    // line just below the fixed header. Category blocks can be taller than the
    // viewport, so this stays reliable where an intersection-ratio threshold
    // would not; the observer (plus scroll/resize) just decides when to recheck.
    const updateActive = () => {
      const line = 140;
      let current = sections[0];
      for (const section of sections) {
        const el = document.getElementById(section.sectionId);
        if (el && el.getBoundingClientRect().top <= line) current = section;
      }
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atBottom) current = sections[sections.length - 1];

      const currentIsCategory = VISIBLE_CATEGORIES.some((c) => c.id === current.sectionId);
      sections.forEach(({ sectionId, navId }) => {
        const nav = document.getElementById(navId);
        if (!nav) return;
        const isCurrent = sectionId === current.sectionId;
        // Keep "FAQ" lit while one of its categories is the current section.
        const isParent = sectionId === "faq" && currentIsCategory;
        nav.classList.toggle("section-active", isCurrent);
        nav.classList.toggle("is-parent-active", isParent);
        if (isCurrent) nav.setAttribute("aria-current", "location");
        else nav.removeAttribute("aria-current");
      });
    };

    const observer = new IntersectionObserver(updateActive, {
      rootMargin: "-140px 0px -40% 0px",
      threshold: [0, 1],
    });
    sections.forEach(({ sectionId }) => {
      const el = document.getElementById(sectionId);
      if (el) observer.observe(el);
    });
    window.addEventListener("scroll", updateActive, { passive: true });
    window.addEventListener("resize", updateActive);
    updateActive();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", updateActive);
      window.removeEventListener("resize", updateActive);
    };
  }, []);

  return (
    <div className="App">
      {/* id="intro" drives the Header's transparent-over-hero scroll behavior */}
      <div className="FaqsHero" id="intro">
        <Header />
        <h1 className="FaqsHero-title">FAQ</h1>
        <p className="FaqsHero-subtitle">
          An overview of the Liberata system, and answers to frequently asked questions.
        </p>
      </div>

      <div className="FaqsBody">
        <div className="Faqs-main">
          <section className="Faqs-section" id="the-liberata-system">
            <div className="section-heading">The Liberata System</div>
            <p className="Faqs-intro">Watch a brief overview video explaining the Liberata system.</p>
            <video
              className="Faqs-system-video"
              src={`${VIDEO_BASE}Cover_Edited_Liberata_Overview.mp4`}
              poster={coverSystem}
              controls
              preload="none"
            />
          </section>

          <section className="Faqs-section" id="faq">
            <div className="section-heading">Frequently Asked Questions</div>
            <div className="Faqs-list">
              {VISIBLE_CATEGORIES.map((category) => (
                <div className="Faqs-category" id={category.id} key={category.id}>
                  <h3 className="Faqs-category-heading">{category.title}</h3>
                  <div className="Faqs-category-rows">
                    {category.faqs.map((faq) => (
                      <FaqRow
                        key={faq.question}
                        faq={faq}
                        open={openQuestion === faq.question}
                        onToggle={() =>
                          setOpenQuestion(openQuestion === faq.question ? null : faq.question)
                        }
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Section rail, sticky alongside the content on desktop */}
        <nav className="Faqs-rail" aria-label="On this page">
          <a href="#the-liberata-system" id="system-nav">The Liberata System</a>
          <a href="#faq" id="faq-nav">FAQ</a>
          <div className="Faqs-rail-categories">
            {VISIBLE_CATEGORIES.map((category) => (
              <a href={`#${category.id}`} id={`${category.id}-nav`} key={category.id}>
                {category.title}
              </a>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}

export default FaqsPage;

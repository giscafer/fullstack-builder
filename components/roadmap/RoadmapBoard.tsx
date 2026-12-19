"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle,
  Clock,
  Compass,
  Flag,
  Target,
} from "@phosphor-icons/react";
import { roadmapTracks, type RoadmapTrack } from "@/content/roadmap";
import { chapterBySlug, chapterPath } from "@/content/curriculum";

const VALID_IDS = new Set(roadmapTracks.map((track) => track.id));

export default function RoadmapBoard() {
  const [activeId, setActiveId] = useState<RoadmapTrack["id"]>("sprint");
  const active = roadmapTracks.find((track) => track.id === activeId) ?? roadmapTracks[0];

  useEffect(() => {
    function syncFromHash() {
      const hash = window.location.hash.replace("#", "");
      if (VALID_IDS.has(hash as RoadmapTrack["id"])) {
        setActiveId(hash as RoadmapTrack["id"]);
      }
    }
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  function select(id: RoadmapTrack["id"]) {
    setActiveId(id);
    window.history.replaceState(null, "", `#${id}`);
  }

  return (
    <div className="roadmap-board">
      <div className="roadmap-tabs" role="tablist" aria-label="学习路线">
        {roadmapTracks.map((track) => (
          <button
            key={track.id}
            type="button"
            role="tab"
            id={`roadmap-tab-${track.id}`}
            aria-selected={active.id === track.id}
            aria-controls={`roadmap-panel-${track.id}`}
            className={active.id === track.id ? "is-active" : ""}
            onClick={() => select(track.id)}
          >
            <span className="roadmap-tab-index">{track.index}</span>
            <span className="roadmap-tab-text">
              <strong>{track.name}</strong>
              <small>{track.duration} · {track.effort}</small>
            </span>
          </button>
        ))}
      </div>

      <div
        className="roadmap-panel"
        role="tabpanel"
        id={`roadmap-panel-${active.id}`}
        aria-labelledby={`roadmap-tab-${active.id}`}
      >
        <header className="roadmap-panel-head">
          <span className="roadmap-kicker">
            <Compass size={15} weight="fill" aria-hidden="true" />
            TRACK {active.index} · {active.duration}
          </span>
          <h2>{active.tagline}</h2>
          <p>{active.audience}</p>
        </header>

        <div className="roadmap-facts">
          <div>
            <Clock size={17} weight="bold" aria-hidden="true" />
            <span>节奏</span>
            <strong>{active.effort}</strong>
          </div>
          <div>
            <Target size={17} weight="bold" aria-hidden="true" />
            <span>最终交付</span>
            <strong>{active.outcome}</strong>
          </div>
        </div>

        <ol className="roadmap-timeline">
          {active.phases.map((phase, index) => (
            <li key={phase.label}>
              <div className="timeline-left">
                <span className="timeline-marker">{String(index + 1).padStart(2, "0")}</span>
                <span className="timeline-label">{phase.label}</span>
              </div>
              <div className="timeline-body">
                <h3>{phase.title}</h3>
                <p className="timeline-focus">{phase.focus}</p>

                <div className="timeline-chapters">
                  {phase.chapters.map((slug) => {
                    const chapter = chapterBySlug.get(slug);
                    if (!chapter) return null;
                    return (
                      <Link key={slug} href={chapterPath(slug)} className="timeline-chapter">
                        <span>{String(chapter.number).padStart(2, "0")}</span>
                        {chapter.title}
                      </Link>
                    );
                  })}
                </div>

                <div className="timeline-output">
                  <div>
                    <span className="timeline-output-label">
                      <BookOpen size={14} weight="bold" aria-hidden="true" />
                      本阶段交付
                    </span>
                    <p>{phase.deliverable}</p>
                  </div>
                  <div>
                    <span className="timeline-output-label">
                      <Flag size={14} weight="bold" aria-hidden="true" />
                      过关检查
                    </span>
                    <p>{phase.checkpoint}</p>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <footer className="roadmap-proof">
          <div>
            <span className="mini-label">结束时应该能拿出</span>
            <ul>
              {active.proof.map((item) => (
                <li key={item}>
                  <CheckCircle size={16} weight="fill" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <Link
            href="/chapters/why-agent-harness"
            className="button button-primary button-small"
          >
            从第 01 章开始
            <ArrowRight size={16} weight="bold" aria-hidden="true" />
          </Link>
        </footer>
      </div>
    </div>
  );
}

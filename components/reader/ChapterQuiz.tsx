"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowCounterClockwise,
  ArrowRight,
  Check,
  X,
} from "@phosphor-icons/react";
import type { QuizQuestion } from "@/content/quizzes";

export default function ChapterQuiz({
  slug,
  title = "本章自测",
  questions,
}: {
  slug: string;
  title?: string;
  questions: QuizQuestion[];
}) {
  const [answers, setAnswers] = useState<Record<number, number>>({});

  const answeredCount = Object.keys(answers).length;
  const correctCount = useMemo(
    () =>
      Object.entries(answers).filter(
        ([questionIndex, optionIndex]) =>
          questions[Number(questionIndex)]?.answer === optionIndex,
      ).length,
    [answers, questions],
  );
  const complete = answeredCount === questions.length;
  const percent =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
  const progress =
    questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  if (questions.length === 0) return null;

  function choose(questionIndex: number, optionIndex: number) {
    if (answers[questionIndex] !== undefined) return;
    setAnswers((current) => ({ ...current, [questionIndex]: optionIndex }));
  }

  function restart() {
    setAnswers({});
  }

  return (
    <section className="quiz-card" id={`quiz-${slug}`} aria-labelledby={`quiz-title-${slug}`}>
      <header className="quiz-head">
        <div>
          <span className="mini-label">CHAPTER CHECK</span>
          <h2 id={`quiz-title-${slug}`}>{title}</h2>
        </div>
        <span className="quiz-count">
          已答 {answeredCount} / {questions.length} · 正确 {correctCount}
        </span>
      </header>
      <div className="quiz-progress" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>

      <div className="quiz-list">
        {questions.map((question, questionIndex) => {
          const chosen = answers[questionIndex];
          const answered = chosen !== undefined;
          const correct = chosen === question.answer;
          return (
            <article
              key={question.id}
              className={`quiz-question ${answered ? (correct ? "is-correct" : "is-wrong") : ""}`}
            >
              <div className="quiz-question-head">
                <span className="quiz-question-number">
                  Q{String(questionIndex + 1).padStart(2, "0")}
                </span>
                <h3>{question.question}</h3>
              </div>
              <div className="quiz-options">
                {question.options.map((option, optionIndex) => {
                  const isAnswer = optionIndex === question.answer;
                  const isChosen = optionIndex === chosen;
                  let optionState = "";
                  if (answered && isAnswer) optionState = "is-correct";
                  else if (answered && isChosen) optionState = "is-wrong";
                  return (
                    <button
                      key={option}
                      type="button"
                      className={`quiz-option ${optionState}`}
                      disabled={answered}
                      onClick={() => choose(questionIndex, optionIndex)}
                      aria-pressed={isChosen}
                    >
                      <span className="quiz-option-key">
                        {String.fromCharCode(65 + optionIndex)}
                      </span>
                      <span className="quiz-option-text">{option}</span>
                      {answered && isAnswer ? (
                        <Check size={17} weight="bold" aria-hidden="true" />
                      ) : null}
                      {answered && isChosen && !isAnswer ? (
                        <X size={17} weight="bold" aria-hidden="true" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
              {answered ? (
                <div
                  className={`quiz-explain ${correct ? "is-correct" : "is-wrong"}`}
                  role="status"
                >
                  <strong>{correct ? "答对了，这是可以带进面试的解释" : "再想一步，关键在取舍"}</strong>
                  <p>{question.explanation}</p>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      {complete ? (
        <footer className="quiz-result">
          <div className="quiz-result-score">
            <strong>{percent}%</strong>
            <span>
              {percent === 100
                ? "全部命中。把这套解释用自己的话复述一遍。"
                : percent >= 70
                  ? "可以进入下一章，但别忘了回看错题的解释。"
                  : "建议回到前面对应小节重读，再重做一次。"}
            </span>
          </div>
          <div className="quiz-result-actions">
            <button type="button" className="button button-ghost button-small" onClick={restart}>
              <ArrowCounterClockwise size={15} weight="bold" aria-hidden="true" />
              重做本章自测
            </button>
            <Link href="/self-test" className="button button-primary button-small">
              继续做自我测试
              <ArrowRight size={15} weight="bold" aria-hidden="true" />
            </Link>
          </div>
        </footer>
      ) : null}
    </section>
  );
}

"use client";

import { ArrowLeft, ArrowRight, Check, RefreshCw, Sparkles } from "lucide-react";
import { useState } from "react";
import { formatPrice, getLowestPrice, type Product } from "@/lib/catalog";

type Mood = "luz" | "floral" | "calidez" | "caracter" | "regalo";
type Moment = "dia" | "noche" | "ambos";
type Answers = { mood?: Mood; moment?: Moment; intensity?: number };

type AromaQuizProps = {
  onViewProduct: (product: Product) => void;
  products: Product[];
};

const moodOptions: Array<{ value: Mood; label: string; hint: string; glyph: string }> = [
  { value: "luz", label: "Luz y frescura", hint: "Cítricos, brisa marina, flores blancas.", glyph: "01" },
  { value: "floral", label: "Dulzura y sofisticación", hint: "Pétalos, iris, frutas suaves.", glyph: "02" },
  { value: "calidez", label: "Misterio y calidez", hint: "Ámbar, vainilla, especias.", glyph: "03" },
  { value: "caracter", label: "Presencia y carácter", hint: "Maderas, vetiver, gran estela.", glyph: "04" },
  { value: "regalo", label: "Quiero regalar", hint: "Una experiencia para descubrir.", glyph: "05" },
];

const momentOptions: Array<{ value: Moment; label: string; hint: string }> = [
  { value: "dia", label: "Día a día", hint: "Para acompañarte sin esfuerzo." },
  { value: "noche", label: "Noche y ocasiones especiales", hint: "Para dejar huella." },
  { value: "ambos", label: "De la mañana a la noche", hint: "Versátil y memorable." },
];

const intensityOptions: Array<{ value: number; label: string; hint: string }> = [
  { value: 2, label: "Sutil y cercana", hint: "Una caricia que se descubre de cerca." },
  { value: 3, label: "Equilibrada", hint: "Presente sin invadir." },
  { value: 5, label: "Intensa y envolvente", hint: "Para que te recuerden." },
];

function getResult(answers: Required<Answers>, products: Product[]): Product {
  const gift = products.find((product) => product.family === "sets");
  if (answers.mood === "regalo" && gift) return gift;
  const candidates = products
    .filter((product) => product.family !== "sets")
    .map((product, index) => {
      let score = product.quizMood === answers.mood ? 20 : 0;
      if (answers.moment === "ambos") {
        score += product.moments.includes("ambos") ? 6 : 1;
      } else {
        score += product.moments.includes(answers.moment) ? 7 : 0;
      }
      score -= Math.abs(product.intensity - answers.intensity) * 2.2;
      return { product, score, index };
    })
    .sort((a, b) => b.score - a.score || a.index - b.index);
  return candidates[0].product;
}

export default function AromaQuiz({ onViewProduct, products }: AromaQuizProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [result, setResult] = useState<Product | null>(null);

  const question = step === 0 ? "¿Cómo quieres que te recuerden?" : step === 1 ? "¿Cuándo quieres llevarlo?" : "¿Qué intensidad buscas?";

  const goBack = () => {
    if (step === 0) return;
    setResult(null);
    setStep((current) => current - 1);
  };

  const restart = () => {
    setAnswers({});
    setResult(null);
    setStep(0);
  };

  const pickMood = (value: Mood) => {
    setAnswers({ ...answers, mood: value });
    setStep(1);
  };

  const pickMoment = (value: Moment) => {
    setAnswers({ ...answers, moment: value });
    setStep(2);
  };

  const pickIntensity = (value: number) => {
    const full = { ...answers, intensity: value } as Required<Answers>;
    setAnswers(full);
    setResult(getResult(full, products));
    setStep(3);
  };

  return (
    <section id="encuentra-tu-aroma" className="quizSection">
      <div className="quizOrb quizOrbOne" aria-hidden="true" />
      <div className="quizOrb quizOrbTwo" aria-hidden="true" />
      <div className="container quizGrid">
        <div className="quizIntro" data-reveal>
          <span className="eyebrow eyebrowLight">
            <Sparkles size={14} /> ENCUENTRA TU AROMA
          </span>
          <h2>
            Tu firma invisible
            <br />
            empieza <em>aquí.</em>
          </h2>
          <p>
            Tres preguntas. Treinta segundos. Una fragancia elegida para la huella que quieres dejar.
          </p>
          <div className="quizMiniFacts" aria-label="Detalles del test olfativo">
            <div>
              <b>01</b>
              <span>Elige tu intención</span>
            </div>
            <div>
              <b>02</b>
              <span>Descubre tu afinidad</span>
            </div>
            <div>
              <b>03</b>
              <span>Enamórate del resultado</span>
            </div>
          </div>
        </div>

        <div className="quizCard" data-reveal>
          {step < 3 && (
            <>
              <div className="quizTop">
                <span>
                  PREGUNTA {step + 1} <i>/ 3</i>
                </span>
                <div className="quizProgress" aria-hidden="true">
                  {[0, 1, 2].map((index) => (
                    <span key={index} className={index <= step ? "isActive" : ""} />
                  ))}
                </div>
              </div>
              <div className="quizBody" key={step}>
                <h3>{question}</h3>
                {step === 0 && (
                  <div className="quizOptions quizOptionsMood">
                    {moodOptions.map((option) => (
                      <button type="button" key={option.value} onClick={() => pickMood(option.value)}>
                        <span className="quizOptionNum">{option.glyph}</span>
                        <span>
                          <b>{option.label}</b>
                          <small>{option.hint}</small>
                        </span>
                        <ArrowRight size={17} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
                {step === 1 && (
                  <div className="quizOptions">
                    {momentOptions.map((option) => (
                      <button type="button" key={option.value} onClick={() => pickMoment(option.value)}>
                        <span>
                          <b>{option.label}</b>
                          <small>{option.hint}</small>
                        </span>
                        <ArrowRight size={17} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
                {step === 2 && (
                  <div className="quizOptions">
                    {intensityOptions.map((option) => (
                      <button type="button" key={option.value} onClick={() => pickIntensity(option.value)}>
                        <span>
                          <b>{option.label}</b>
                          <small>{option.hint}</small>
                        </span>
                        <ArrowRight size={17} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {step > 0 && (
                <button type="button" className="quizBack" onClick={goBack}>
                  <ArrowLeft size={15} /> Volver
                </button>
              )}
            </>
          )}

          {step === 3 && result && (
            <div className="quizResult" aria-live="polite">
              <span className="quizResultLabel">
                <Check size={14} /> TU AFINIDAD OLFATIVA
              </span>
              <div className="quizResultMain">
                <div className="quizResultImage" style={{ background: result.tone.background }}>
                  <img src={result.image} alt={result.imageAlt} />
                </div>
                <div className="quizResultText">
                  <span>{result.olfactiveFamily}</span>
                  <h3>{result.name}</h3>
                  <p className="quizResultTagline">{result.tagline}</p>
                  <p>{result.description}</p>
                  <small>Desde {formatPrice(getLowestPrice(result))}</small>
                </div>
              </div>
              <div className="quizResultActions">
                <button type="button" className="btn btnGold" onClick={() => onViewProduct(result)}>
                  Conocer esta fragancia <ArrowRight size={16} />
                </button>
                <button type="button" className="quizRestart" onClick={restart}>
                  <RefreshCw size={14} /> Volver a intentar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

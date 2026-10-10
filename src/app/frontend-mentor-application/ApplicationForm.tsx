"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  EMPTY_FORM_VALUES,
  FIELD_ORDER,
  FRONTEND_LEVELS,
  FULL_NAME_MAX,
  LINKEDIN_URL_MAX,
  TEXT_LIMITS,
  WEEKLY_HOURS,
  validateApplication,
  type FieldErrors,
  type MentorshipField,
  type MentorshipFormValues,
  type TextField,
} from "@/lib/mentorship/schema";
import { submitMentorshipApplication } from "./actions";

const inputClass =
  "w-full rounded-md border bg-muted/40 px-3 py-2.5 text-base text-foreground placeholder:text-muted-foreground/50 transition-colors focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-destructive sm:text-sm";

const labelClass = "text-sm font-medium text-foreground";
const errorClass = "text-sm text-destructive";
const hintClass = "text-xs text-muted-foreground";

const TEXT_QUESTIONS: ReadonlyArray<{
  name: TextField;
  label: string;
  placeholder: string;
  hint?: string;
  rows: number;
}> = [
  {
    name: "frontendGoal",
    label: "Frontend alanında ulaşmak istediğin hedef nedir?",
    placeholder:
      "Örneğin: React öğrenmek, portföy oluşturmak veya iş başvurusu yapabilecek seviyeye gelmek.",
    rows: 4,
  },
  {
    name: "motivation",
    label: "Neden bu mentörlük programına katılmak istiyorsun?",
    placeholder:
      "Kendinden, motivasyonundan ve bu programdan beklentilerinden bahset.",
    rows: 6,
  },
  {
    name: "sixMonthGoal",
    label:
      "Önümüzdeki 6 ay içinde frontend alanında neyi başarmak istiyorsun?",
    placeholder:
      "6 ay sonra hangi becerilere sahip olmak ve neler geliştirebilmek istiyorsun?",
    rows: 4,
  },
  {
    name: "scheduleObstacles",
    label:
      "Haftalık çalışma programına uymakta zorlanmana neden olabilecek bir durum var mı?",
    placeholder:
      "Zamanını planlamanı etkileyebilecek durumları ve programa nasıl zaman ayırmayı planladığını açıklayabilirsin.",
    hint: "Özel veya hassas kişisel ayrıntılar paylaşmana gerek yok. Bu cevap yalnızca programa ayırabileceğin zamanı gerçekçi şekilde planlamak için kullanılır.",
    rows: 4,
  },
];

const fieldId = (name: MentorshipField) => `mentor-${name}`;
const errorId = (name: MentorshipField) => `mentor-${name}-error`;

function describedBy(...ids: Array<string | false | undefined>) {
  const value = ids.filter(Boolean).join(" ");
  return value || undefined;
}

function FieldError({ name, error }: { name: MentorshipField; error?: string }) {
  if (!error) return null;
  return (
    <p id={errorId(name)} className={errorClass}>
      {error}
    </p>
  );
}

function RequiredMark() {
  return (
    <span aria-hidden="true" className="text-muted-foreground">
      {" "}
      *
    </span>
  );
}

function RadioGroup({
  name,
  legend,
  options,
  value,
  error,
  onChange,
}: {
  name: "frontendLevel" | "weeklyHours";
  legend: ReactNode;
  options: ReadonlyArray<{ value: string; label: string }>;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset
      className="flex flex-col gap-3"
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId(name) : undefined}
    >
      <legend className={`${labelClass} mb-3`}>
        {legend}
        <RequiredMark />
      </legend>
      <div className="flex flex-col gap-2">
        {options.map((option, index) => {
          const id = index === 0 ? fieldId(name) : `${fieldId(name)}-${index}`;
          return (
            <label
              key={option.value}
              htmlFor={id}
              className="flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground has-checked:border-ring has-checked:text-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
            >
              <input
                id={id}
                type="radio"
                name={name}
                value={option.value}
                checked={value === option.value}
                onChange={() => onChange(option.value)}
                required
                className="size-4 shrink-0 accent-foreground focus-visible:outline-none"
              />
              {option.label}
            </label>
          );
        })}
      </div>
      <FieldError name={name} error={error} />
    </fieldset>
  );
}

export default function ApplicationForm() {
  const [values, setValues] = useState<MentorshipFormValues>(EMPTY_FORM_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [isPending, startTransition] = useTransition();
  // Guards against double submits before React re-renders with isPending.
  const submittingRef = useRef(false);
  const formErrorRef = useRef<HTMLDivElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (submitted) successHeadingRef.current?.focus();
  }, [submitted]);

  useEffect(() => {
    if (formError) formErrorRef.current?.focus();
  }, [formError]);

  function update<K extends MentorshipField>(
    name: K,
    value: MentorshipFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  function focusFirstError(fieldErrors: FieldErrors) {
    const first = FIELD_ORDER.find((name) => fieldErrors[name]);
    if (first) document.getElementById(fieldId(first))?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    setFormError(null);
    const result = validateApplication(values);
    if (!result.ok) {
      setErrors(result.errors);
      focusFirstError(result.errors);
      return;
    }

    const website = new FormData(event.currentTarget).get("website");
    submittingRef.current = true;

    startTransition(async () => {
      try {
        const response = await submitMentorshipApplication({
          ...values,
          website: typeof website === "string" ? website : "",
        });

        if (response.status === "success") {
          setSubmitted(true);
        } else if (response.status === "invalid") {
          setErrors(response.errors);
          focusFirstError(response.errors);
        } else {
          setFormError(response.message);
        }
      } catch {
        setFormError(
          "Bağlantı sırasında bir sorun oluştu. Cevapların korunuyor; lütfen tekrar dene.",
        );
      } finally {
        submittingRef.current = false;
      }
    });
  }

  if (submitted) {
    return (
      <section
        aria-labelledby="mentor-success-title"
        className="flex flex-col gap-3 rounded-lg border px-5 py-8 sm:px-8"
      >
        <h2
          id="mentor-success-title"
          ref={successHeadingRef}
          tabIndex={-1}
          className="text-xl font-semibold tracking-tight focus:outline-none"
        >
          Başvurun alındı!
        </h2>
        <p className="text-muted-foreground">
          Frontend mentörlük programına gösterdiğin ilgi için teşekkür ederim.
          Başvuruları inceleyerek programa en uygun 3 kişiyle iletişime
          geçeceğim.
        </p>
      </section>
    );
  }

  const textInputs = [
    {
      name: "fullName" as const,
      label: "Adın ve soyadın",
      type: "text",
      placeholder: "Adın ve soyadın",
      autoComplete: "name",
      maxLength: FULL_NAME_MAX,
    },
    {
      name: "linkedinUrl" as const,
      label: "LinkedIn profilin",
      type: "url",
      placeholder: "https://www.linkedin.com/in/...",
      autoComplete: "url",
      maxLength: LINKEDIN_URL_MAX,
    },
  ];

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      aria-busy={isPending}
      className="flex flex-col gap-8"
    >
      <p className={hintClass}>
        <span aria-hidden="true">*</span> ile işaretli tüm alanlar zorunludur.
      </p>

      {textInputs.map((field) => (
        <div key={field.name} className="flex flex-col gap-2">
          <label htmlFor={fieldId(field.name)} className={labelClass}>
            {field.label}
            <RequiredMark />
          </label>
          <input
            id={fieldId(field.name)}
            name={field.name}
            type={field.type}
            inputMode={field.type === "url" ? "url" : undefined}
            autoComplete={field.autoComplete}
            autoCapitalize={field.type === "url" ? "none" : "words"}
            spellCheck={false}
            placeholder={field.placeholder}
            maxLength={field.maxLength}
            required
            value={values[field.name]}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              update(field.name, e.target.value)
            }
            aria-invalid={errors[field.name] ? true : undefined}
            aria-describedby={describedBy(
              errors[field.name] && errorId(field.name),
            )}
            className={inputClass}
          />
          <FieldError name={field.name} error={errors[field.name]} />
        </div>
      ))}

      <RadioGroup
        name="frontendLevel"
        legend="Frontend seviyen nedir?"
        options={FRONTEND_LEVELS}
        value={values.frontendLevel}
        error={errors.frontendLevel}
        onChange={(value) => update("frontendLevel", value)}
      />

      <RadioGroup
        name="weeklyHours"
        legend="Haftada kaç saat ayırabilirsin?"
        options={WEEKLY_HOURS}
        value={values.weeklyHours}
        error={errors.weeklyHours}
        onChange={(value) => update("weeklyHours", value)}
      />

      {TEXT_QUESTIONS.map((question) => {
        const max = TEXT_LIMITS[question.name];
        const value = values[question.name];
        const error = errors[question.name];
        const hintId = `${fieldId(question.name)}-hint`;
        const countId = `${fieldId(question.name)}-count`;
        return (
          <div key={question.name} className="flex flex-col gap-2">
            <label htmlFor={fieldId(question.name)} className={labelClass}>
              {question.label}
              <RequiredMark />
            </label>
            {question.hint && (
              <p id={hintId} className={hintClass}>
                {question.hint}
              </p>
            )}
            <textarea
              id={fieldId(question.name)}
              name={question.name}
              rows={question.rows}
              placeholder={question.placeholder}
              maxLength={max}
              required
              value={value}
              onChange={(e) => update(question.name, e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy(
                error && errorId(question.name),
                question.hint && hintId,
                countId,
              )}
              className={`${inputClass} resize-y leading-relaxed`}
            />
            <div className="flex items-start justify-between gap-4">
              <FieldError name={question.name} error={error} />
              <p
                id={countId}
                className={`${hintClass} ml-auto shrink-0 tabular-nums`}
              >
                {value.length}/{max}
                <span className="sr-only"> karakter</span>
              </p>
            </div>
          </div>
        );
      })}

      <div className="flex flex-col gap-2">
        <div className="flex items-start gap-3">
          <input
            id={fieldId("commitmentAccepted")}
            name="commitmentAccepted"
            type="checkbox"
            checked={values.commitmentAccepted}
            onChange={(e) => update("commitmentAccepted", e.target.checked)}
            required
            aria-invalid={errors.commitmentAccepted ? true : undefined}
            aria-describedby={describedBy(
              errors.commitmentAccepted && errorId("commitmentAccepted"),
            )}
            className="mt-0.5 size-4 shrink-0 accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          />
          <label
            htmlFor={fieldId("commitmentAccepted")}
            className="text-sm leading-relaxed text-muted-foreground"
          >
            <span className="font-medium text-foreground">
              Çalışma taahhüdü
              <RequiredMark />
            </span>
            <br />
            Düzenli çalışmayı, verilen görevleri tamamlamayı, proje geliştirmeyi
            ve uzun vadeli programa zaman ayırmayı kabul ediyorum.
          </label>
        </div>
        <FieldError
          name="commitmentAccepted"
          error={errors.commitmentAccepted}
        />
      </div>

      {/* Honeypot for bots: hidden from people and assistive tech. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="mentor-website">Web siten</label>
        <input
          id="mentor-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </div>

      {formError && (
        <div
          ref={formErrorRef}
          role="alert"
          tabIndex={-1}
          className="rounded-md border border-destructive/50 px-4 py-3 text-sm text-foreground focus:outline-none"
        >
          {formError}
        </div>
      )}

      <div className="flex flex-col gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex w-full items-center justify-center rounded-md bg-foreground px-5 py-3 text-sm font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:self-start"
        >
          {isPending ? "Gönderiliyor…" : "Mentörlük Başvurusu Yap"}
        </button>
        <p className={hintClass} aria-live="polite">
          {isPending
            ? "Başvurun gönderiliyor, lütfen bekle."
            : "Cevapların yalnızca başvuruları değerlendirmek için kullanılır."}
        </p>
      </div>
    </form>
  );
}

"use client";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "./ui/button";
import { signup, safeReturn } from "@/lib/schema";
import { z } from "zod";
import Link from "next/link";
import { Boxes, ArrowRight } from "lucide-react";

type Props = {
  url: string;
  method?: "POST" | "PATCH" | "DELETE";
  label: string;
  to?: string;
  question?: string;
  children?: ReactNode;
  disabled?: boolean;
  secondary?: boolean;
  success?: string;
};
export function Form({
  url,
  method = "POST",
  label,
  to,
  question,
  children,
  disabled,
  secondary,
  success,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const router = useRouter();
  return (
    <form
      method="post"
      className="action"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data: Record<string, unknown> = Object.fromEntries(
          new FormData(form),
        );
        for (const key of [
          "prodID",
          "qty",
          "cateID",
          "prodPrice",
          "stock",
          "expectedTotal",
        ])
          if (key in data) data[key] = Number(data[key]);
        if ("isActive" in data) data.isActive = data.isActive === "true";
        if (
          (question || data.isActive === false) &&
          !confirm(question || "상품 판매를 중지하시겠습니까?")
        )
          return;
        setBusy(true);
        setError("");
        setDone(false);
        try {
          const result = await request(url, method, data);
          if (to) {
            window.location.assign(to.replace(":id", String(result.orderID)));
            return;
          }
          router.refresh();
          setDone(true);
        } catch (err) {
          setError(message(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      {children}
      <Button
        type="submit"
        variant={secondary ? "outline" : "default"}
        disabled={busy || disabled}
      >
        {busy ? "처리 중…" : label}
      </Button>
      {error && <small role="alert">{error}</small>}
      {done && success && <small role="status">{success}</small>}
    </form>
  );
}
function message(e: unknown) {
  return e instanceof Error ? e.message : "다시 시도하세요.";
}
async function request(
  url: string,
  method: string,
  data: Record<string, unknown>,
) {
  const response = await fetch("/api/" + url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: Object.keys(data).length ? JSON.stringify(data) : undefined,
  });
  const result = response.status === 204 ? {} : await response.json();
  if (!response.ok) throw new Error(result.message);
  return result;
}
export function Auth({ mode }: { mode: "login" | "signup" | "admin" }) {
  const register = mode === "signup",
    admin = mode === "admin";
  const title = register ? "회원가입" : admin ? "관리자 로그인" : "로그인";
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const fields = register
    ? ["loginId", "password", "confirm", "name", "address"]
    : ["loginId", "password"];
  const names: Record<string, string> = {
    loginId: "아이디",
    password: "비밀번호",
    confirm: "비밀번호 확인",
    name: "이름",
    address: "주소",
  };
  return (
    <main className="auth">
      <section className="authBox">
        <div className="intro">
          <Link href="/" className="brand">
            <Boxes />
            DemoShop
          </Link>
          <div>
            <p className="eyebrow">{admin ? "OPERATIONS" : "TECH STORE"}</p>
            <h1>
              {admin ? "스토어 관리" : "나의 다음 기기,\n여기서 시작하세요."}
            </h1>
            <p>
              {admin
                ? "직원 전용 공간입니다."
                : "노트북부터 PC 부품까지 한곳에서 만나보세요."}
            </p>
          </div>
          <div className="art" aria-hidden="true" />
        </div>
        <div className="authForm">
          <h2>{title}</h2>
          <form
            method="post"
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const data = Object.fromEntries(new FormData(form));
              if (register) {
                const valid = signup.safeParse(data);
                const issues: Record<string, string[]> = valid.success
                  ? {}
                  : z.flattenError(valid.error).fieldErrors;
                if (
                  form.elements.namedItem("confirm") instanceof
                    HTMLInputElement &&
                  (form.elements.namedItem("confirm") as HTMLInputElement)
                    .value !== data.password
                )
                  issues.confirm = ["비밀번호가 일치하지 않습니다."];
                if (Object.keys(issues).length) {
                  setErrors(issues);
                  return;
                }
              }
              setBusy(true);
              setErrors({});
              try {
                await request(
                  admin ? "admin/auth/login" : "auth/" + mode,
                  "POST",
                  data,
                );
                window.location.assign(
                  admin
                    ? "/admin"
                    : register
                      ? "/login"
                      : safeReturn(
                          new URLSearchParams(location.search).get("returnTo"),
                        ),
                );
              } catch (err) {
                setErrors({ form: [message(err)] });
                setBusy(false);
              }
            }}
          >
            {fields.map((key) => (
              <label key={key}>
                {names[key]}
                <input
                  required
                  id={key}
                  name={key === "confirm" ? undefined : key}
                  type={
                    ["password", "confirm"].includes(key) ? "password" : "text"
                  }
                  autoComplete={
                    key === "loginId"
                      ? "username"
                      : key === "address"
                        ? "street-address"
                        : key === "name"
                          ? "name"
                          : register
                            ? "new-password"
                            : "current-password"
                  }
                  placeholder={
                    register && key === "password"
                      ? "영문·숫자 포함 8~64자"
                      : register && key === "loginId"
                        ? "영문·숫자·밑줄 4~20자"
                        : names[key] + " 입력"
                  }
                />
                {errors[key] && <small role="alert">{errors[key][0]}</small>}
              </label>
            ))}
            {errors.form && <small role="alert">{errors.form[0]}</small>}
            <Button disabled={busy} size="lg">
              {title}
              <ArrowRight />
            </Button>
          </form>
          <div className="row between">
            {!admin && (
              <Link href={register ? "/login" : "/signup"}>
                {register ? "로그인" : "회원가입"}
              </Link>
            )}
            <Link href={admin ? "/login" : "/admin/login"}>
              {admin ? "고객 로그인" : "직원 로그인"}
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

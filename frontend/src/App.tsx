import { FormEvent, useState } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  Shield,
  UserRound,
  X
} from "lucide-react";

import { api } from "./lib/api";


type User = {
  id: number;
  username: string;
  name: string;
  email: string;
  role: string;
};


type AuthResponse = {
  access_token: string;
  user: User;
};


type AuthModalProps = {
  onClose: () => void;
  onSuccess: (user: User) => void;
};


function AuthModal({
  onClose,
  onSuccess
}: AuthModalProps) {

  const [mode, setMode] =
    useState<"login" | "register">("login");

  const [username, setUsername] =
    useState("");

  const [name, setName] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");


  async function submit(
    event: FormEvent<HTMLFormElement>
  ) {

    event.preventDefault();

    setError("");

    if (username.trim().length < 3) {
      setError(
        "Username must contain at least 3 characters."
      );
      return;
    }

    if (password.length < 8) {
      setError(
        "Password must contain at least 8 characters."
      );
      return;
    }

    if (
      mode === "register" &&
      name.trim().length < 2
    ) {
      setError("Please enter your full name.");
      return;
    }

    setLoading(true);

    try {

      let result: AuthResponse;

      if (mode === "register") {

        result = await api<AuthResponse>(
          "/api/auth/register",
          {
            method: "POST",

            body: JSON.stringify({
              username: username.trim(),
              name: name.trim(),
              email: email.trim(),
              password
            })
          }
        );

      } else {

        result = await api<AuthResponse>(
          "/api/auth/login",
          {
            method: "POST",

            body: JSON.stringify({
              username: username.trim(),
              password
            })
          }
        );
      }


      localStorage.setItem(
        "access_token",
        result.access_token
      );

      localStorage.setItem(
        "user",
        JSON.stringify(result.user)
      );


      onSuccess(result.user);

    } catch (error) {

      setError(
        error instanceof Error
          ? error.message
          : "Authentication failed."
      );

    } finally {

      setLoading(false);

    }
  }


  return (

    <div
      className="
        fixed inset-0 z-50
        flex items-center justify-center
        bg-black/60 p-4
      "
      onMouseDown={(event) => {

        if (
          event.target === event.currentTarget
        ) {
          onClose();
        }

      }}
    >

      <div
        className="
          w-full max-w-md
          rounded-3xl bg-white
          p-6 shadow-2xl
          sm:p-8
        "
      >

        <div
          className="
            mb-6 flex
            items-start justify-between
          "
        >

          <div>

            <div
              className="
                mb-3 flex h-11 w-11
                items-center justify-center
                rounded-xl bg-teal-700
                text-white
              "
            >
              <Shield size={23} />
            </div>

            <h2
              className="
                text-2xl font-black
                text-slate-900
              "
            >
              {mode === "login"
                ? "Welcome back"
                : "Create your account"}
            </h2>

            <p
              className="
                mt-1 text-sm
                text-slate-500
              "
            >
              {mode === "login"
                ? "Login using your username and password."
                : "Choose your own username and password."}
            </p>

          </div>


          <button
            type="button"
            onClick={onClose}
            className="
              rounded-lg p-2
              text-slate-500
              hover:bg-slate-100
            "
          >
            <X size={20} />
          </button>

        </div>


        <form
          onSubmit={submit}
          className="space-y-4"
        >

          <label className="block">

            <span
              className="
                mb-2 block
                text-sm font-bold
              "
            >
              Username
            </span>

            <div className="relative">

              <UserRound
                className="
                  absolute left-3
                  top-3.5 text-slate-400
                "
                size={18}
              />

              <input
                value={username}
                onChange={(e) =>
                  setUsername(e.target.value)
                }
                required
                autoComplete="username"
                placeholder="Choose username"
                className="
                  w-full rounded-xl
                  border border-slate-300
                  py-3 pl-10 pr-3
                  outline-none
                  focus:border-teal-600
                "
              />

            </div>

          </label>


          {mode === "register" && (

            <>

              <label className="block">

                <span
                  className="
                    mb-2 block
                    text-sm font-bold
                  "
                >
                  Full Name
                </span>

                <input
                  value={name}
                  onChange={(e) =>
                    setName(e.target.value)
                  }
                  required
                  placeholder="Your full name"
                  className="
                    w-full rounded-xl
                    border border-slate-300
                    p-3 outline-none
                    focus:border-teal-600
                  "
                />

              </label>


              <label className="block">

                <span
                  className="
                    mb-2 block
                    text-sm font-bold
                  "
                >
                  Email
                </span>

                <input
                  type="email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                  required
                  placeholder="you@example.com"
                  className="
                    w-full rounded-xl
                    border border-slate-300
                    p-3 outline-none
                    focus:border-teal-600
                  "
                />

              </label>

            </>

          )}


          <label className="block">

            <span
              className="
                mb-2 block
                text-sm font-bold
              "
            >
              Password
            </span>

            <div className="relative">

              <LockKeyhole
                className="
                  absolute left-3
                  top-3.5 text-slate-400
                "
                size={18}
              />

              <input
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                required
                minLength={8}
                autoComplete={
                  mode === "login"
                    ? "current-password"
                    : "new-password"
                }
                placeholder="Minimum 8 characters"
                className="
                  w-full rounded-xl
                  border border-slate-300
                  py-3 pl-10 pr-12
                  outline-none
                  focus:border-teal-600
                "
              />


              <button
                type="button"
                onClick={() =>
                  setShowPassword(
                    !showPassword
                  )
                }
                className="
                  absolute right-2
                  top-2 rounded-lg
                  p-2 text-slate-500
                "
              >

                {showPassword
                  ? <EyeOff size={18} />
                  : <Eye size={18} />
                }

              </button>

            </div>

          </label>


          {error && (

            <div
              className="
                rounded-xl
                bg-rose-50
                p-3 text-sm
                font-semibold
                text-rose-700
              "
            >
              {error}
            </div>

          )}


          <button
            type="submit"
            disabled={loading}
            className="
              flex w-full
              items-center justify-center
              rounded-xl bg-teal-700
              px-5 py-3
              font-bold text-white
              hover:bg-teal-800
              disabled:opacity-60
            "
          >

            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Login"
                : "Create account"
            }

            {!loading && (
              <ArrowRight
                size={18}
                className="ml-2"
              />
            )}

          </button>

        </form>


        <div
          className="
            mt-5 text-center
            text-sm text-slate-500
          "
        >

          {mode === "login"
            ? "Don't have an account?"
            : "Already have an account?"
          }

          {" "}

          <button
            type="button"
            onClick={() => {

              setMode(
                mode === "login"
                  ? "register"
                  : "login"
              );

              setError("");

            }}
            className="
              font-bold
              text-teal-700
              hover:underline
            "
          >
            {mode === "login"
              ? "Register"
              : "Login"
            }
          </button>

        </div>

      </div>

    </div>

  );
}


export default function App() {

  const [authOpen, setAuthOpen] =
    useState(false);

  const [user, setUser] =
    useState<User | null>(() => {

      const saved =
        localStorage.getItem("user");

      if (!saved) {
        return null;
      }

      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }

    });


  function logout() {

    localStorage.removeItem(
      "access_token"
    );

    localStorage.removeItem(
      "user"
    );

    setUser(null);

  }


  return (

    <div
      className="
        min-h-screen
        bg-slate-50
        text-slate-900
      "
    >

      <header
        className="
          sticky top-0 z-40
          border-b border-slate-200
          bg-white/95
        "
      >

        <div
          className="
            mx-auto flex max-w-7xl
            items-center justify-between
            px-4 py-3 sm:px-6
          "
        >

          <div
            className="
              flex items-center gap-3
            "
          >

            <div
              className="
                flex h-10 w-10
                items-center justify-center
                rounded-xl bg-teal-700
                text-white
              "
            >
              <Shield size={22} />
            </div>

            <div>

              <div
                className="
                  font-extrabold
                  tracking-tight
                "
              >
                CitizenShield
              </div>

              <div
                className="
                  hidden text-xs
                  text-slate-500
                  sm:block
                "
              >
                Online Crime Reporting Platform
              </div>

            </div>

          </div>


          {user ? (

            <div
              className="
                flex items-center gap-3
              "
            >

              <div
                className="
                  hidden text-right sm:block
                "
              >

                <div
                  className="
                    text-sm font-bold
                  "
                >
                  {user.username}
                </div>

                <div
                  className="
                    text-xs text-slate-500
                  "
                >
                  {user.role}
                </div>

              </div>


              <button
                type="button"
                onClick={logout}
                className="
                  rounded-xl
                  bg-slate-900
                  px-4 py-2
                  text-sm font-bold
                  text-white
                "
              >
                Logout
              </button>

            </div>

          ) : (

            <button
              type="button"
              onClick={() =>
                setAuthOpen(true)
              }
              className="
                rounded-xl
                bg-slate-900
                px-4 py-2
                text-sm font-bold
                text-white
                hover:bg-slate-800
              "
            >
              Login
            </button>

          )}

        </div>

      </header>


      <main
        className="
          mx-auto max-w-7xl
          px-4 py-8
          sm:px-6
          lg:py-12
        "
      >

        <section
          className="
            rounded-3xl
            bg-slate-900
            p-7 text-white
            shadow-xl
            sm:p-10
          "
        >

          <div
            className="max-w-3xl"
          >

            <div
              className="
                mb-4 inline-flex
                items-center gap-2
                rounded-full
                bg-white/10
                px-3 py-1.5
                text-xs font-bold
                text-teal-200
              "
            >

              <Shield size={14} />

              CITIZEN-FIRST REPORTING

            </div>


            <h1
              className="
                text-3xl font-black
                tracking-tight
                sm:text-5xl
              "
            >

              Report a crime or
              cybercrime

              <span
                className="
                  text-teal-300
                "
              >
                {" "}without confusion.
              </span>

            </h1>


            <p
              className="
                mt-4
                text-sm leading-6
                text-slate-300
                sm:text-base
              "
            >

              Create an account with
              your own username and
              password, then use the
              reporting platform.

            </p>


            <div
              className="mt-7"
            >

              {!user ? (

                <button
                  type="button"
                  onClick={() =>
                    setAuthOpen(true)
                  }
                  className="
                    rounded-xl
                    bg-teal-500
                    px-5 py-3
                    font-extrabold
                    text-slate-950
                    hover:bg-teal-400
                  "
                >

                  Login / Register

                  <ArrowRight
                    className="
                      ml-1 inline
                    "
                    size={18}
                  />

                </button>

              ) : (

                <div
                  className="
                    inline-flex
                    rounded-xl
                    bg-white/10
                    px-5 py-3
                    text-sm font-bold
                  "
                >

                  Logged in as

                  <span
                    className="
                      ml-1
                      text-teal-300
                    "
                  >
                    {user.username}
                  </span>

                </div>

              )}

            </div>

          </div>

        </section>


        <section
          className="
            mt-7
            grid gap-4
            sm:grid-cols-2
            lg:grid-cols-4
          "
        >

          {[
            ["29", "Major modules"],
            ["12", "Major UX issues"],
            ["24/7", "Online access"],
            ["1", "Citizen portal"]
          ].map(
            ([number, label]) => (

              <div
                key={label}
                className="
                  rounded-2xl
                  border border-slate-200
                  bg-white
                  p-5 shadow-sm
                "
              >

                <div
                  className="
                    text-2xl font-black
                  "
                >
                  {number}
                </div>

                <div
                  className="
                    mt-1
                    text-sm font-semibold
                    text-slate-500
                  "
                >
                  {label}
                </div>

              </div>

            )
          )}

        </section>

      </main>


      <footer
        className="
          border-t
          border-slate-200
          bg-white
        "
      >

        <div
          className="
            mx-auto max-w-7xl
            px-4 py-8
            text-xs text-slate-500
            sm:px-6
          "
        >
          CitizenShield development platform.
        </div>

      </footer>


      {authOpen && (

        <AuthModal
          onClose={() =>
            setAuthOpen(false)
          }

          onSuccess={(loggedInUser) => {

            setUser(loggedInUser);

            setAuthOpen(false);

          }}
        />

      )}

    </div>

  );
}

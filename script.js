/*
  INSTRUÇÕES
  1) Cole o SUPABASE_URL e SUPABASE_ANON_KEY do projeto Jane abaixo.
  2) Se a Edge Function /functions/v1/delete-account não existir, crie uma RPC e ajuste o nome em DELETE_RPC_NAME.
*/


// Fallback RPC (ex.: funcao SQL delete_user) se a Edge Function não existir.
const DELETE_RPC_NAME = "delete_user";

const supabaseClient = window.supabase?.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const signupForm = document.getElementById("signup-form");
const loginForm = document.getElementById("login-form");
const deleteForm = document.getElementById("delete-form");
const contactForm = document.getElementById("contact-form");
const signupMessage = document.getElementById("signup-message");
const loginMessage = document.getElementById("login-message");
const deleteMessage = document.getElementById("delete-message");
const contactFormMessage = document.getElementById("contact-form-message");
const navToggle = document.querySelector(".nav-toggle");
const navLinks = document.querySelectorAll(".nav-links a");
const logoImg = document.querySelector(".brand-logo");
const recoverButton = document.getElementById("recover-password");
const CONTACT_ENDPOINT = "https://formsubmit.co/ajax/contato@appjane.com";

const hasConfig =
  SUPABASE_URL &&
  SUPABASE_ANON_KEY &&
  !SUPABASE_URL.includes("COLE_") &&
  !SUPABASE_ANON_KEY.includes("COLE_");

const EMAIL_EXISTS_TEXT = "Este e‑mail já está cadastrado. Clique em recuperar senha.";

if (navToggle) {
  navToggle.addEventListener("click", () => {
    document.body.classList.toggle("nav-open");
  });
}

navLinks.forEach((link) => {
  link.addEventListener("click", () => {
    document.body.classList.remove("nav-open");
  });
});

if (logoImg) {
  logoImg.addEventListener("load", () => {
    if (logoImg.naturalWidth > 0) {
      document.documentElement.classList.add("logo-loaded");
    }
  });
  logoImg.addEventListener("error", () => {
    document.documentElement.classList.remove("logo-loaded");
  });
  if (logoImg.complete && logoImg.naturalWidth > 0) {
    document.documentElement.classList.add("logo-loaded");
  }
}

if (!hasConfig || !supabaseClient) {
  setMessage(
    signupMessage,
    "Configure o SUPABASE_URL e o SUPABASE_ANON_KEY no script.js para ativar os formulários.",
    "error"
  );
  setMessage(
    loginMessage,
    "Configure o SUPABASE_URL e o SUPABASE_ANON_KEY no script.js para ativar os formulários.",
    "error"
  );
  setMessage(
    deleteMessage,
    "Configure o SUPABASE_URL e o SUPABASE_ANON_KEY no script.js para ativar os formulários.",
    "error"
  );
  disableForm(signupForm, true);
  disableForm(loginForm, true);
  disableForm(deleteForm, true);
}

if (signupForm) {
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!hasConfig || !supabaseClient) {
      return;
    }

    const formData = new FormData(signupForm);
    const name = String(formData.get("name") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");

    if (!isValidEmail(email)) {
      return setMessage(signupMessage, "Digite um e‑mail válido.", "error");
    }

    if (password.length < 6) {
      return setMessage(signupMessage, "A senha deve ter no mínimo 6 caracteres.", "error");
    }

    setLoading(signupForm, true);
    setMessage(signupMessage, "Criando sua conta...", "");

    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
          phone,
        },
      },
    });

    const emailExists =
      Boolean(data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) ||
      isEmailAlreadyUsed(error);

    if (emailExists) {
      setMessage(signupMessage, EMAIL_EXISTS_TEXT, "error");
      setLoading(signupForm, false);
      return;
    }

    if (error) {
      setMessage(signupMessage, "Não foi possível criar sua conta. Tente novamente.", "error");
      setLoading(signupForm, false);
      return;
    }

    setMessage(
      signupMessage,
      "Cadastro criado com sucesso. Abra o app para continuar.",
      "success"
    );
    signupForm.reset();
    setLoading(signupForm, false);
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!hasConfig || !supabaseClient) {
      return;
    }

    const formData = new FormData(loginForm);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");

    if (!isValidEmail(email)) {
      return setMessage(loginMessage, "Digite um e‑mail válido.", "error");
    }

    if (password.length < 6) {
      return setMessage(loginMessage, "A senha deve ter no mínimo 6 caracteres.", "error");
    }

    setLoading(loginForm, true);
    setMessage(loginMessage, "Entrando na sua conta...", "");

    const { error } = await supabaseClient.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      const message = (error.message || "").toLowerCase();
      const invalid =
        message.includes("invalid") ||
        message.includes("credentials") ||
        message.includes("senha") ||
        message.includes("login");
      setMessage(
        loginMessage,
        invalid ? "E‑mail ou senha inválidos." : "Não foi possível entrar. Tente novamente.",
        "error"
      );
      setLoading(loginForm, false);
      return;
    }

    document.body.classList.add("auth-visible");
    setMessage(loginMessage, "Login realizado com sucesso. Continue no app.", "success");
    loginForm.reset();
    setLoading(loginForm, false);
  });
}

if (recoverButton) {
  recoverButton.addEventListener("click", async () => {
    if (!hasConfig || !supabaseClient) {
      return;
    }

    const email = String(loginForm?.querySelector("input[name='email']")?.value || "").trim();

    if (!isValidEmail(email)) {
      return setMessage(loginMessage, "Digite o e‑mail para recuperar a senha.", "error");
    }

    setMessage(loginMessage, "Enviando link de recuperação...", "");

    const { error } = await supabaseClient.auth.resetPasswordForEmail(email);

    if (error) {
      setMessage(loginMessage, "Não foi possível enviar o link. Tente novamente.", "error");
      return;
    }

    setMessage(loginMessage, "Link de recuperação enviado. Verifique seu e‑mail.", "success");
  });
}

if (deleteForm) {
  deleteForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!hasConfig || !supabaseClient) {
      return;
    }

    const formData = new FormData(deleteForm);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");
    const confirm = document.getElementById("delete-confirm");

    if (!confirm?.checked) {
      return setMessage(deleteMessage, "Confirme que deseja excluir sua conta.", "error");
    }

    if (email && !isValidEmail(email)) {
      return setMessage(deleteMessage, "Digite um e‑mail válido.", "error");
    }

    if (password && password.length < 6) {
      return setMessage(deleteMessage, "A senha deve ter no mínimo 6 caracteres.", "error");
    }

    setLoading(deleteForm, true);
    setMessage(deleteMessage, "Validando seus dados...", "");

    try {
      const session = await getSessionOrSignIn(email, password);

      if (!session) {
        setMessage(
          deleteMessage,
          "Entre com e‑mail e senha ou esteja logado no app para excluir a conta.",
          "error"
        );
        setLoading(deleteForm, false);
        return;
      }

      const edgeResult = await tryEdgeDelete(session, email);

      if (edgeResult.ok) {
        await supabaseClient.auth.signOut();
        setMessage(deleteMessage, "Conta excluída com sucesso.", "success");
        deleteForm.reset();
        setLoading(deleteForm, false);
        return;
      }

      if (edgeResult.status !== 404 && edgeResult.status !== 405) {
        setMessage(
          deleteMessage,
          "Não foi possível excluir sua conta. Tente novamente ou fale com o suporte.",
          "error"
        );
        setLoading(deleteForm, false);
        return;
      }

      const rpcResult = await tryRpcDelete(session);

      if (rpcResult.ok) {
        await supabaseClient.auth.signOut();
        setMessage(deleteMessage, "Conta excluída com sucesso.", "success");
        deleteForm.reset();
        setLoading(deleteForm, false);
        return;
      }

      setMessage(
        deleteMessage,
        "Configuração necessária: crie a Edge Function /functions/v1/delete-account ou a RPC 'delete_user'.",
        "error"
      );
    } catch (err) {
      setMessage(deleteMessage, "Não foi possível excluir sua conta. Tente novamente.", "error");
    }

    setLoading(deleteForm, false);
  });
}

setupReveal();
setupCarousels();
setupAccessTabs();
checkSession();
setupTabs();
setupContactForm();

function setMessage(target, message, type) {
  if (!target) {
    return;
  }
  target.textContent = message;
  target.className = "form-message";
  if (type === "success") {
    target.classList.add("success");
  }
  if (type === "error") {
    target.classList.add("error");
  }
}

function disableForm(form, disabled) {
  if (!form) {
    return;
  }
  form.querySelectorAll("input, button[type='submit']").forEach((el) => {
    el.disabled = disabled;
  });
}

function setLoading(form, loading) {
  if (!form) {
    return;
  }
  form.querySelectorAll("button").forEach((button) => {
    button.disabled = loading;
  });
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isEmailAlreadyUsed(error) {
  const message = (error?.message || "").toLowerCase();
  return (
    message.includes("already") ||
    message.includes("exists") ||
    message.includes("registered")
  );
}

async function getSessionOrSignIn(email, password) {
  const { data } = await supabaseClient.auth.getSession();
  if (data?.session) {
    return data.session;
  }

  if (!email || !password) {
    return null;
  }

  const { data: signInData, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw error;
  }

  return signInData.session;
}

async function tryEdgeDelete(session, email) {
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/delete-account`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        apikey: SUPABASE_ANON_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email }),
    });

    return { ok: response.ok, status: response.status };
  } catch (err) {
    return { ok: false, status: 0 };
  }
}

async function tryRpcDelete(session) {
  const { error } = await supabaseClient.rpc(DELETE_RPC_NAME, {
    user_id: session.user.id,
  });

  if (error) {
    return { ok: false };
  }

  return { ok: true };
}

function setupReveal() {
  const revealElements = Array.from(document.querySelectorAll(".reveal"));

  if (!revealElements.length) {
    return;
  }

  const markVisibleInView = () => {
    const viewHeight = window.innerHeight || document.documentElement.clientHeight;
    revealElements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const isVisible = rect.top < viewHeight * 0.9 && rect.bottom > 0;
      if (isVisible) {
        el.classList.add("is-visible");
      }
    });
  };

  if (!("IntersectionObserver" in window)) {
    revealElements.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  revealElements.forEach((el) => observer.observe(el));
  markVisibleInView();
  document.documentElement.classList.add("js");
}

function setupCarousels() {
  const carousels = document.querySelectorAll("[data-carousel]");
  if (!carousels.length) {
    return;
  }

  carousels.forEach((carousel) => {
    const slides = Array.from(carousel.querySelectorAll("img"));
    if (slides.length <= 1) {
      return;
    }

    let index = 0;
    setInterval(() => {
      slides[index].classList.remove("is-active");
      index = (index + 1) % slides.length;
      slides[index].classList.add("is-active");
    }, 4200);
  });
}

function setupAccessTabs() {
  const panels = document.querySelectorAll("[data-access-panel]");
  if (!panels.length) {
    return;
  }

  const accessCard = document.querySelector(".access-card");
  const updateCardState = (target) => {
    if (accessCard) {
      accessCard.classList.toggle("is-signup", target === "signup");
    }
  };

  const activate = (target) => {
    const tabs = document.querySelectorAll("[data-access-tab]");
    const links = document.querySelectorAll("[data-access-link]");
    tabs.forEach((item) => item.classList.remove("is-active"));
    panels.forEach((panel) => panel.classList.remove("is-active"));
    const tab = document.querySelector(`[data-access-tab=\"${target}\"]`);
    const panel = document.querySelector(`[data-access-panel=\"${target}\"]`);
    if (tab) {
      tab.classList.add("is-active");
    }
    if (panel) {
      panel.classList.add("is-active");
    }
    links.forEach((link) => link.classList.remove("is-active"));
    const activeLink = document.querySelector(`[data-access-link=\"${target}\"]`);
    if (activeLink) {
      activeLink.classList.add("is-active");
    }
    if (target === "signup") {
      window.location.hash = "criar-conta";
    } else {
      window.location.hash = "entrar";
    }
    updateCardState(target);
  };

  const handleSwitch = (event) => {
    const targetEl = event.currentTarget;
    if (!targetEl) {
      return;
    }
    event.preventDefault();
    const target = targetEl.dataset.accessTab || targetEl.dataset.accessLink;
    if (target) {
      activate(target);
    }
  };

  const tabs = document.querySelectorAll("[data-access-tab]");
  const links = document.querySelectorAll("[data-access-link]");
  tabs.forEach((tab) => tab.addEventListener("click", handleSwitch));
  links.forEach((link) => link.addEventListener("click", handleSwitch));

  const hash = window.location.hash.replace("#", "");
  if (hash === "criar-conta" || hash === "cadastro") {
    activate("signup");
  } else if (hash === "entrar") {
    activate("login");
  } else {
    updateCardState("login");
  }
}

function setupTabs() {
  const tabGroups = document.querySelectorAll("[data-tabs]");

  tabGroups.forEach((group) => {
    const buttons = group.querySelectorAll("[data-tab-target]");
    const contents = group.parentElement?.querySelectorAll("[data-tab]") || [];

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const target = button.getAttribute("data-tab-target");

        buttons.forEach((btn) => btn.classList.remove("is-active"));
        button.classList.add("is-active");

        contents.forEach((content) => {
          content.classList.toggle("is-active", content.getAttribute("data-tab") === target);
        });
      });
    });
  });
}

function setupContactForm() {
  if (!contactForm) {
    return;
  }

  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (window.location.protocol === "file:") {
      setMessage(
        contactFormMessage,
        "Para enviar daqui mesmo, abra o site em um servidor local (ex.: Live Server em http://localhost).",
        "error"
      );
      return;
    }

    const formData = new FormData(contactForm);
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const message = String(formData.get("message") || "").trim();

    if (!name || !email || !message) {
      setMessage(contactFormMessage, "Preencha nome, e-mail e mensagem.", "error");
      return;
    }

    if (!isValidEmail(email)) {
      setMessage(contactFormMessage, "Digite um e-mail válido.", "error");
      return;
    }

    setLoading(contactForm, true);
    setMessage(contactFormMessage, "Enviando mensagem...", "");

    try {
      const response = await fetch(CONTACT_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          message,
          _subject: "Novo contato pelo site Jane",
          _captcha: "false",
          _template: "table",
        }),
      });

      const data = await response.json().catch(() => ({}));
      const sent = data?.success === true || data?.success === "true";
      const apiMessage = String(data?.message || "");

      if (!response.ok || !sent) {
        if (apiMessage.toLowerCase().includes("open this page through a web server")) {
          setMessage(
            contactFormMessage,
            "Abra o site via http://localhost (Live Server). Em file:// o envio é bloqueado.",
            "error"
          );
          return;
        }

        if (
          apiMessage.toLowerCase().includes("needs activation") ||
          apiMessage.toLowerCase().includes("activate form")
        ) {
          setMessage(
            contactFormMessage,
            "Falta ativar o formulario de contato. Abra o e-mail contato@appjane.com, localize a mensagem do FormSubmit e clique em 'Activate Form' (verifique spam).",
            "error"
          );
          return;
        }

        if (apiMessage) {
          setMessage(contactFormMessage, apiMessage, "error");
          return;
        }

        throw new Error("contact-send-failed");
      }

      setMessage(
        contactFormMessage,
        "Mensagem enviada com sucesso. Em breve entraremos em contato.",
        "success"
      );
      contactForm.reset();
    } catch (error) {
      setMessage(
        contactFormMessage,
        "Não foi possível enviar agora. Tente novamente em instantes.",
        "error"
      );
    } finally {
      setLoading(contactForm, false);
    }
  });
}

async function checkSession() {
  if (!hasConfig || !supabaseClient) {
    return;
  }

  const { data } = await supabaseClient.auth.getSession();
  if (data?.session) {
    document.body.classList.add("auth-visible");
  }
}

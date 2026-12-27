/* RAMON GROUP User Portal client. API origin is served by the Cloudflare Worker custom domain. */
const RAMON_API = "https://api.ramongroup.ir";
const portalApi = async (path, options={}) => {
  const response = await fetch(RAMON_API + path, {
    method: options.method || "GET",
    credentials: "include",
    headers: {"Content-Type":"application/json", ...(options.headers||{})},
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  let data={}; try{data=await response.json()}catch{}
  if(!response.ok) throw new Error(data.message || data.error || "ارتباط با سامانه برقرار نشد. کمی بعد دوباره تلاش کنید.");
  return data;
};
const portalMessage = (node, message, error=false) => {
  if(!node)return; node.textContent=message||""; node.classList.toggle("error",!!error);
};
const portalReturnTarget = () => {
  const target=new URLSearchParams(location.search).get("next")||"user-panel.html";
  const allowed=["user-panel.html","portal-dashboard.html","portal-reports.html"];
  return allowed.includes(target)?target:"user-panel.html";
};
const portalRequireLogin = async () => {
  try{const data=await portalApi("/api/auth/me");return data.user||data;}
  catch{return null;}
};
document.addEventListener("DOMContentLoaded",()=>{
  document.querySelectorAll("[data-portal-target]").forEach(link=>{
    link.addEventListener("click",async event=>{
      event.preventDefault();
      const target=link.getAttribute("data-portal-target");
      const user=await portalRequireLogin();
      location.href=user?target:"portal-login.html?next="+encodeURIComponent(target);
    });
  });
  const loginForm=document.getElementById("portalLoginForm");
  if(loginForm) loginForm.addEventListener("submit",async event=>{
    event.preventDefault(); const msg=document.getElementById("portalMessage");
    const btn=loginForm.querySelector("button[type=submit]"); btn.disabled=true;
    portalMessage(msg,"در حال بررسی اطلاعات ورود...");
    try{
      const data=await portalApi("/api/auth/login",{method:"POST",body:{
        phone:document.getElementById("portalPhone").value.trim(),
        password:document.getElementById("portalPassword").value
      }});
      location.href=portalReturnTarget();
    }catch(error){portalMessage(msg,error.message,true);btn.disabled=false;}
  });
  const registerForm=document.getElementById("portalRegisterForm");
  if(registerForm) registerForm.addEventListener("submit",async event=>{
    event.preventDefault();const msg=document.getElementById("portalMessage");
    const btn=registerForm.querySelector("button[type=submit]");btn.disabled=true;
    portalMessage(msg,"در حال ایجاد حساب کاربری...");
    try{
      const data=await portalApi("/api/auth/register",{method:"POST",body:{
        phone:document.getElementById("portalPhone").value.trim(),
        password:document.getElementById("portalPassword").value,
        password_confirm:document.getElementById("portalPasswordConfirm").value
      }});
      document.getElementById("portalRegisterStep1").classList.add("portal-hidden");
      document.getElementById("portalRegisterStep2").classList.remove("portal-hidden");
      document.querySelectorAll(".portal-step")[0].classList.remove("active");
      document.querySelectorAll(".portal-step")[1].classList.add("active");
      const connect=document.getElementById("portalConnectBot");
      if(data.bot_link){connect.href=data.bot_link;connect.classList.remove("portal-hidden");}
      else portalMessage(msg,"حساب ایجاد شد؛ برای اتصال بله، لینک ربات دریافت نشد. لطفاً دوباره تلاش کنید.",true);
      portalMessage(msg,"حساب شما ایجاد شد. اگر عضو کانال هستید، نیازی به عضویت مجدد نیست؛ سپس ربات رامون را باز کنید تا حساب بله شما متصل شود.");
    }catch(error){portalMessage(msg,error.message,true);btn.disabled=false;}
  });
  const verify=document.getElementById("portalVerifyMembership");
  if(verify) verify.addEventListener("click",async()=>{
    const msg=document.getElementById("portalMessage");verify.disabled=true;
    portalMessage(msg,"در حال بررسی عضویت کانال و اتصال حساب...");
    try{
      const data=await portalApi("/api/auth/bale/verify",{method:"POST",body:{}});
      if(data.verified){portalMessage(msg,"عضویت تأیید شد. در حال ورود به پنل کاربری...");location.href="user-panel.html";}
      else{portalMessage(msg,data.message||"هنوز اتصال حساب بله کامل نشده است. ابتدا وارد ربات رامون شوید و دوباره بررسی کنید.");verify.disabled=false;}
    }catch(error){portalMessage(msg,error.message,true);verify.disabled=false;}
  });
  const logout=document.getElementById("portalLogout");
  if(logout)logout.addEventListener("click",async()=>{try{await portalApi("/api/auth/logout",{method:"POST",body:{}});}finally{location.href="portal-login.html";}});
  const panel=document.getElementById("portalUserName");
  if(panel) portalRequireLogin().then(user=>{
    if(!user){location.href="portal-login.html?next=user-panel.html";return;}
    panel.textContent=user.phone||"کاربر رامون";
  });
  const service=document.getElementById("portalServiceGate");
  if(service) portalRequireLogin().then(user=>{
    if(!user){location.href="portal-login.html?next="+encodeURIComponent(service.dataset.next||"user-panel.html");return;}
    document.getElementById("portalServiceTitle").textContent=service.dataset.title||"فضای کاری رامون";
  });
});

$("form").onsubmit = async e => {
  e.preventDefault();
  if (!db) return $("msg").textContent = "Not connected.";
  const f = e.target.elements;
  const { error } = await db.rpc("send_enquiry", { p_name: f.who.value, p_email: f.email.value, p_message: f.text.value });
  $("msg").textContent = error ? error.message : "Thank you, your message has been saved for our team.";
  if (!error) e.target.reset();
};

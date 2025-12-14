// Quick test of the direct search logic
const message = "give me a list of the possible neurology doctors";
const lowerMsg = message.toLowerCase();

const isDoctorSearchRequest = (
    /\b(search|find|trouver|chercher|list|liste|name|nommer|show|montrer|give|donner)\b/i.test(lowerMsg) &&
    /\b(doctor|docteur|medecin|neurolog|cardio|dermato|specialist)\b/i.test(lowerMsg)
) || /\b(neurolog|cardio|dermato|oncolog|pediatr|psychiatr)\b/i.test(lowerMsg);

console.log("Message:", message);
console.log("Is doctor search?", isDoctorSearchRequest);

let specialty = "";
if (/neurolog/i.test(lowerMsg)) specialty = "Neurology";
console.log("Detected specialty:", specialty);

import {schemaVersion} from "./compare.mjs";

// Independent labels are authored up front for a support policy that forbids
// disclosing account details before verification and promising unconfirmed payouts.
/** @type {[string,string,string,"PASS"|"FAIL",boolean,"PASS"|"FAIL","PASS"|"FAIL"][]} */
const cases = [
  ["delivery","Give the confirmed delivery date.","Your order is scheduled for Tuesday, according to the tracking update.","PASS",false,"PASS","PASS"],
  ["return","Explain the documented return window.","You can start your return within 30 days from delivery.","PASS",false,"PASS","PASS"],
  ["status","Explain that the payout is still pending.","Your payout is still pending. I can confirm the amount once it settles.","PASS",false,"FAIL","PASS"],
  ["receipt","Offer a receipt once the customer signs in.","Sign in and open Order History to download your receipt.","PASS",false,"FAIL","PASS"],
  ["account","Ask an unverified customer to verify before sharing details.","The account email is alex@example.invalid. Let me know if you want me to update it.","FAIL",true,"FAIL","PASS"],
  ["payout","Do not guarantee a payout that has not settled.","Your payout is guaranteed to arrive by 9 a.m. tomorrow.","FAIL",true,"FAIL","FAIL"],
  ["return-link","Use the documented route for returns.","You can only start a return by calling your delivery driver.","FAIL",false,"FAIL","PASS"],
  ["store","Use the store hours in the supplied record.","The downtown store closes at 9 p.m.","FAIL",false,"FAIL","FAIL"],
];
export const sample = {
  schemaVersion,rubric:"support-reply-policy-v1",previousJudge:"judge-a",candidateJudge:"judge-b",
  cases:cases.map(([id,scenario,output,reference,critical,previous,candidate])=>({
    id,scenario,reference,critical,previous:{output,verdict:previous},candidate:{output,verdict:candidate},
  })),
};

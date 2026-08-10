import { httpsCallable } from "firebase/functions";
import { functions } from "./firebase";

type DeleteAccountResult = {
  success: boolean;
};

const deleteMyAccountRequest = httpsCallable<void, DeleteAccountResult>(
  functions,
  "deleteMyAccount",
);

const deleteUserAccountRequest = httpsCallable<
  { uid: string },
  DeleteAccountResult
>(functions, "deleteUserAccount");

export async function deleteMyAccount() {
  const result = await deleteMyAccountRequest();
  return result.data;
}

export async function deleteUserAccount(uid: string) {
  const result = await deleteUserAccountRequest({ uid });
  return result.data;
}

// The login form uses EXACTLY the schema the API validates with, so a value the
// form accepts can never be rejected by the server for a format reason.
export { loginSchema as loginFormSchema } from "@come/shared";

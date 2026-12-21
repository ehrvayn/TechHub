import { query } from "@/lib/database/db";
import UsersQuery from "@/lib/models/usersQuery";
import { cleanName, validateName } from "@/lib/names";
import {
  hasCompletedProfile,
  isDatabaseConnectionUser,
  requiresOnboarding,
} from "@/lib/onboarding";

export type Auth0UserProfile = {
  sub: string;
  email?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
};

export const resolveAuth0Names = (auth0User: Auth0UserProfile) => {
  let firstName = cleanName(auth0User.given_name);
  let lastName = cleanName(auth0User.family_name);

  // Email/password users ("auth0|...") have no real name claims. Social
  // providers such as GitHub may only send the full "name", so split it.
  if (!isDatabaseConnectionUser(auth0User.sub) && (!firstName || !lastName)) {
    const fullName = cleanName(auth0User.name);

    if (fullName && !fullName.includes("@")) {
      const parts = fullName.split(/\s+/);

      if (parts.length > 1) {
        firstName = firstName ?? parts[0];
        lastName = lastName ?? parts.slice(1).join(" ");
      } else {
        firstName = firstName ?? parts[0];
      }
    }
  }

  return { firstName, lastName };
};

export const syncUser = async (auth0User: Auth0UserProfile) => {
  try {
    if (!auth0User.email) {
      return { success: false, message: "No email on Auth0 user." };
    }

    const { query: findSql, values: findValues } = UsersQuery.findByAuth0Id(
      auth0User.sub,
    );
    const existing = await query(findSql, findValues);

    if (existing.rows.length > 0) {
      const user = existing.rows[0];
      const { firstName, lastName } = resolveAuth0Names(auth0User);
      const needsFirst = !cleanName(user.first_name) && firstName;
      const needsLast = !cleanName(user.last_name) && lastName;

      if (needsFirst || needsLast) {
        const { query: updateSql, values: updateValues } =
          UsersQuery.updateNameIfMissing(auth0User.sub, firstName, lastName);
        const updated = await query(updateSql, updateValues);

        return {
          success: true,
          message: "User updated",
          user: updated.rows[0],
        };
      }

      return {
        success: true,
        message: "User already exists",
        user,
      };
    }

    const { firstName, lastName } = resolveAuth0Names(auth0User);
    const { query: createSql, values: createValues } = UsersQuery.create(
      auth0User.sub,
      auth0User.email,
      firstName,
      lastName,
      auth0User.picture ?? null,
    );
    const created = await query(createSql, createValues);

    return { success: true, message: "User created", user: created.rows[0] };
  } catch (error) {
    console.log(error);
    return { success: false, message: "Something went wrong!" };
  }
};

export const getOnboardingStatus = async (auth0Id: string) => {
  try {
    const { query: findSql, values: findValues } =
      UsersQuery.findByAuth0Id(auth0Id);
    const result = await query(findSql, findValues);
    return requiresOnboarding(auth0Id, result.rows[0]);
  } catch (error) {
    console.log(error);
    return false;
  }
};

export const completeOnboarding = async (
  auth0Id: string,
  firstNameInput: unknown,
  lastNameInput: unknown,
) => {
  try {
    if (!isDatabaseConnectionUser(auth0Id)) {
      return {
        success: false,
        status: 403,
        message: "Onboarding is only for email and password accounts.",
      };
    }

    const firstNameError = validateName(firstNameInput, "First name");
    if (firstNameError) {
      return { success: false, status: 400, message: firstNameError };
    }

    const lastNameError = validateName(lastNameInput, "Last name");
    if (lastNameError) {
      return { success: false, status: 400, message: lastNameError };
    }

    const { query: findSql, values: findValues } =
      UsersQuery.findByAuth0Id(auth0Id);
    const existing = await query(findSql, findValues);
    const user = existing.rows[0];

    if (!user) {
      return {
        success: false,
        status: 404,
        message: "We couldn't find your account. Please sign in again.",
      };
    }

    if (hasCompletedProfile(user)) {
      return {
        success: false,
        status: 409,
        message: "Your profile is already set up.",
      };
    }

    const { query: updateSql, values: updateValues } = UsersQuery.updateNames(
      auth0Id,
      cleanName(firstNameInput),
      cleanName(lastNameInput),
    );
    const updated = await query(updateSql, updateValues);

    return {
      success: true,
      status: 200,
      message: "Profile saved.",
      user: updated.rows[0],
    };
  } catch (error) {
    console.log(error);
    return {
      success: false,
      status: 500,
      message: "We couldn't save your name. Please try again.",
    };
  }
};

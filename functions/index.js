const { onCall, HttpsError } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");

admin.initializeApp();

const db = admin.firestore();

/**
 * Read-only account deletion preview.
 * This function intentionally DOES NOT delete Firestore, Storage, or Auth data.
 * It lets us verify the user's related records before implementing deletion.
 */
exports.previewAccountDeletion = onCall(async (request) => {
  if (!request.auth || !request.auth.uid) {
    throw new HttpsError("unauthenticated", "Please sign in first.");
  }

  const uid = request.auth.uid;

  try {
    const [
      userDoc,
      publicProfileDoc,
      likesFrom,
      likesTo,
      passesFrom,
      passesTo,
      matches,
      chats,
      blocksFrom,
      blocksTo,
      reportsFrom,
      reportsTo,
      dailyLikeUsage
    ] = await Promise.all([
      db.collection("users").doc(uid).get(),
      db.collection("publicProfiles").doc(uid).get(),
      db.collection("likes").where("from", "==", uid).get(),
      db.collection("likes").where("to", "==", uid).get(),
      db.collection("passes").where("from", "==", uid).get(),
      db.collection("passes").where("to", "==", uid).get(),
      db.collection("matches").where("users", "array-contains", uid).get(),
      db.collection("chats").where("users", "array-contains", uid).get(),
      db.collection("blocks").where("blockerId", "==", uid).get(),
      db.collection("blocks").where("blockedId", "==", uid).get(),
      db.collection("reports").where("reporterId", "==", uid).get(),
      db.collection("reports").where("reportedUserId", "==", uid).get(),
      db.collection("dailyLikeUsage").where("uid", "==", uid).get()
    ]);

    return {
      readOnly: true,
      deletionPerformed: false,
      uid,
      records: {
        userProfile: userDoc.exists ? 1 : 0,
        publicProfile: publicProfileDoc.exists ? 1 : 0,
        likesSent: likesFrom.size,
        likesReceived: likesTo.size,
        passesSent: passesFrom.size,
        passesReceived: passesTo.size,
        matches: matches.size,
        chats: chats.size,
        blocksCreated: blocksFrom.size,
        blocksReceived: blocksTo.size,
        reportsSubmitted: reportsFrom.size,
        reportsAboutUser: reportsTo.size,
        dailyLikeUsageRecords: dailyLikeUsage.size
      },
      note: "This is a preview only. No account or data has been deleted."
    };
  } catch (error) {
    console.error("Account deletion preview failed", error);
    throw new HttpsError("internal", "Could not prepare the account deletion preview.");
  }
});

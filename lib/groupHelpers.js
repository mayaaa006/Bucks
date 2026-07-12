import { prisma } from "./prisma.js";

async function getGroupMemberIds(groupId) {
  const members = await prisma.groupMember.findMany({
    where: { groupId: groupId },
    select: { memberId: true },
  });
  return members.map((m) => m.memberId);
}

export { getGroupMemberIds };

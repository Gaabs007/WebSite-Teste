import {
  teamMembers,
  type InsertTeamMember,
} from "../../../drizzle/schema";
import BaseRepo from "./base";
import FileLinkRepo from "./fileLink";

export default class TeamMemberRepo extends BaseRepo<typeof teamMembers> {
  constructor(private readonly fileLinks = new FileLinkRepo()) {
    super(teamMembers);
  }

  async createWithPhoto(data: InsertTeamMember, photoFileId: number) {
    const created = await this.create(data);
    await this.setPhoto(created.id, photoFileId);
    return created;
  }

  async setPhoto(memberId: number, photoFileId: number) {
    await this.fileLinks.replaceRole("teamMember", memberId, "photo", [
      photoFileId,
    ]);
  }

  async delete(id: number): Promise<void> {
    await this.fileLinks.deleteByOwner("teamMember", id);
    await super.delete(id);
  }
}

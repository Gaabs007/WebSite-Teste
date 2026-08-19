import type { FileRecord, TeamMember } from "../../../drizzle/schema";
import FilePresenter from "./file";

export type TeamMemberView = TeamMember & {
  photoFileId: number;
  photoUrl: string;
  photoFile: FileRecord;
};

export default class TeamMemberPresenter {
  constructor(private readonly files = new FilePresenter()) {}

  async many(rows: TeamMember[]): Promise<TeamMemberView[]> {
    if (rows.length === 0) return [];

    const byOwner = await this.files.linksForOwners(
      "teamMember",
      rows.map((row) => row.id)
    );

    return rows.map((member) => {
      const photoFile = this.files.requireFile(
        byOwner.get(member.id),
        "photo",
        "Team member photo"
      );
      return {
        ...member,
        photoFileId: photoFile.id,
        photoFile,
        photoUrl: photoFile.url,
      };
    });
  }

  async one(member: TeamMember): Promise<TeamMemberView> {
    const [view] = await this.many([member]);
    return view;
  }
}

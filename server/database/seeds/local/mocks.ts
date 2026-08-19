import { eq } from "drizzle-orm";
import {
  albumPosts,
  documents,
  podcasts,
  teamMembers,
  users,
} from "../../../../drizzle/schema";
import { fileStorage } from "../../../storage";
import {
  albumPostRepo,
  documentRepo,
  podcastRepo,
  teamMemberRepo,
} from "../../repositories";
import { defineSeed } from "../lib/types";

async function requireAdminId(db: any): Promise<number> {
  const [admin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, "admin"))
    .limit(1);

  if (!admin) {
    throw new Error('Admin user required. Run the "admin" seed first.');
  }

  return admin.id;
}

async function isEmpty(db: any, table: any): Promise<boolean> {
  const rows = await db.select({ id: table.id }).from(table).limit(1);
  return rows.length === 0;
}

/** Register an external URL as a `files` row (provider=external). */
async function externalFile(url: string, uploadedBy: number) {
  return fileStorage.registerExternal({ url, uploadedBy });
}

async function externalFiles(urls: string[], uploadedBy: number) {
  return Promise.all(urls.map((url) => externalFile(url, uploadedBy)));
}

const PODCAST_FIXTURES = [
  {
    title: "Saberes da Floresta — Episódio 1",
    description:
      "Conversa sobre práticas tradicionais de manejo da terra e memória oral nas comunidades.",
    mediaType: "audio" as const,
    mediaUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    thumbnailUrl: "https://picsum.photos/seed/podcast-audio-1/800/450",
  },
  {
    title: "Cantos e Narrativas — Episódio 2",
    description:
      "Registros sonoros de cantos e narrativas compartilhadas por anciãos e anciãs.",
    mediaType: "audio" as const,
    mediaUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    thumbnailUrl: "https://picsum.photos/seed/podcast-audio-2/800/450",
  },
  {
    title: "Território e Identidade — Vídeo",
    description:
      "Registro audiovisual sobre a relação entre território, cultura e identidade.",
    mediaType: "video" as const,
    // External YouTube URL → fileLinks role=media (same path as admin ExternalMediaField)
    mediaUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
    thumbnailUrl: "https://picsum.photos/seed/podcast-video-1/800/450",
  },
];

const ALBUM_FIXTURES = [
  {
    title: "Encontro de Saberes 2024",
    description:
      "Registros fotográficos do encontro anual com oficinas, rodas de conversa e apresentações.",
    imageSeeds: ["album-1a", "album-1b", "album-1c"],
  },
  {
    title: "Oficina de Artesanato",
    description:
      "Momentos da oficina de cestaria e pintura corporal com jovens da comunidade.",
    imageSeeds: ["album-2a", "album-2b"],
  },
  {
    title: "Paisagens do Território",
    description:
      "Imagens do rio, da floresta e dos caminhos percorridos no mapeamento participativo.",
    imageSeeds: ["album-3a", "album-3b", "album-3c", "album-3d"],
  },
];

const TEAM_FIXTURES = [
  {
    name: "Ana Ribeiro",
    role: "Coordenação geral",
    description:
      "Responsável pela articulação do projeto e pela interlocução com as comunidades parceiras.",
    photoSeed: "team-ana",
  },
  {
    name: "João Potiguara",
    role: "Pesquisa e memória",
    description:
      "Conduz entrevistas, catalogação de acervos e curadoria dos conteúdos audiovisuais.",
    photoSeed: "team-joao",
  },
  {
    name: "Maria Santos",
    role: "Educação e mediação",
    description:
      "Desenvolve materiais pedagógicos e media oficinas com escolas e coletivos locais.",
    photoSeed: "team-maria",
  },
  {
    name: "Carlos Mendes",
    role: "Produção audiovisual",
    description:
      "Cuida da gravação, edição e publicação dos podcasts e registros em vídeo.",
    photoSeed: "team-carlos",
  },
];

const DOCUMENT_FIXTURES = [
  {
    title: "Carta de Princípios do Projeto",
    description:
      "Documento orientador com valores, ética de pesquisa e compromissos com as comunidades.",
  },
  {
    title: "Relatório Anual 2024",
    description:
      "Síntese das atividades, encontros e resultados alcançados no último ciclo.",
  },
  {
    title: "Guia de Boas Práticas Audiovisuais",
    description:
      "Orientações para registro, consentimento informado e uso de imagens e áudios.",
  },
];

const SAMPLE_PDF =
  "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf";

/**
 * Local mock content.
 * Flow matches production APIs:
 *   1. register external `files`
 *   2. create domain rows via repos
 *   3. repos write polymorphic `fileLinks` (media/thumbnail/image/photo/attachment)
 */
export const mocksSeed = defineSeed({
  id: "mocks",
  description: "Mock podcasts, album posts, team members and documents",
  order: 20,
  tags: ["mocks", "content"],
  async run({ db }) {
    const createdBy = await requireAdminId(db);

    if (await isEmpty(db, podcasts)) {
      for (const fixture of PODCAST_FIXTURES) {
        const media = await externalFile(fixture.mediaUrl, createdBy);
        const thumbnail = await externalFile(fixture.thumbnailUrl, createdBy);

        await podcastRepo.createWithFiles(
          {
            title: fixture.title,
            description: fixture.description,
            mediaType: fixture.mediaType,
            createdBy,
          },
          {
            mediaFileId: media.id,
            thumbnailFileId: thumbnail.id,
          }
        );
      }
      console.log(`  inserted ${PODCAST_FIXTURES.length} podcasts (+ fileLinks)`);
    } else {
      console.log("  podcasts already present — skipping");
    }

    if (await isEmpty(db, albumPosts)) {
      for (const fixture of ALBUM_FIXTURES) {
        const images = await externalFiles(
          fixture.imageSeeds.map(
            (seed) => `https://picsum.photos/seed/${seed}/900/600`
          ),
          createdBy
        );

        await albumPostRepo.createWithImages(
          {
            title: fixture.title,
            description: fixture.description,
            createdBy,
          },
          images.map((file) => file.id)
        );
      }
      console.log(
        `  inserted ${ALBUM_FIXTURES.length} album posts (+ fileLinks image)`
      );
    } else {
      console.log("  album posts already present — skipping");
    }

    if (await isEmpty(db, teamMembers)) {
      for (const fixture of TEAM_FIXTURES) {
        const photo = await externalFile(
          `https://picsum.photos/seed/${fixture.photoSeed}/400/400`,
          createdBy
        );

        await teamMemberRepo.createWithPhoto(
          {
            name: fixture.name,
            role: fixture.role,
            description: fixture.description,
            createdBy,
          },
          photo.id
        );
      }
      console.log(
        `  inserted ${TEAM_FIXTURES.length} team members (+ fileLinks photo)`
      );
    } else {
      console.log("  team members already present — skipping");
    }

    if (await isEmpty(db, documents)) {
      const pdf = await externalFile(SAMPLE_PDF, createdBy);

      for (const fixture of DOCUMENT_FIXTURES) {
        await documentRepo.createWithFile(
          {
            title: fixture.title,
            description: fixture.description,
            createdBy,
          },
          pdf.id
        );
      }
      console.log(
        `  inserted ${DOCUMENT_FIXTURES.length} documents (+ fileLinks attachment)`
      );
    } else {
      console.log("  documents already present — skipping");
    }
  },
});

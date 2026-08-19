import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Music, Play, Loader2 } from "lucide-react";
import { useState } from "react";
import { toYoutubeEmbedUrl } from "@/lib/uploadFile";

export default function Podcasts() {
  const { data: podcasts = [], isLoading } = trpc.podcasts.list.useQuery();
  const [selectedPodcast, setSelectedPodcast] = useState<typeof podcasts[0] | null>(null);
  return (
    <div className="min-h-screen pt-24 pb-12">
      <div className="container">
        <div className="mb-12">
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-foreground mb-4">
            Podcasts
          </h1>
          <p className="text-lg text-foreground/80 max-w-2xl">
            Ouça histórias, conhecimentos e tradições indígenas contadas por especialistas e membros da comunidade.
          </p>
        </div>

        {selectedPodcast && (
          <div className="fixed inset-0 bg-black/50 z-40 flex items-center justify-center p-4">
            <Card className="w-full max-w-2xl">
              <CardHeader className="flex flex-row items-start justify-between">
                <div className="flex-1">
                  <CardTitle>{selectedPodcast.title}</CardTitle>
                  <CardDescription className="mt-2">
                    {selectedPodcast.description}
                  </CardDescription>
                </div>
                <button
                  onClick={() => setSelectedPodcast(null)}
                  className="text-foreground/50 hover:text-foreground ml-4"
                >
                  ✕
                </button>
              </CardHeader>
              <CardContent>
                {selectedPodcast.mediaType === "audio" ? (
                  <audio
                    className="w-full mb-4"
                    src={selectedPodcast.mediaUrl}
                    controls
                    autoPlay
                  />
                ) : (
                  <iframe
                    className="w-full aspect-video rounded-lg mb-4"
                    src={toYoutubeEmbedUrl(selectedPodcast.mediaUrl)}
                    title="YouTube video player"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                )}
                <Button
                  variant="outline"
                  onClick={() => setSelectedPodcast(null)}
                  className="w-full"
                >
                  Fechar
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : podcasts.length === 0 ? (
          <div className="text-center py-12">
            <Music className="w-12 h-12 text-foreground/30 mx-auto mb-4" />
            <p className="text-foreground/60">Nenhum podcast disponível no momento.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {podcasts.map((podcast) => (
              <Card
                key={podcast.id}
                className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer border-2 border-transparent hover:border-primary/50"
                onClick={() => setSelectedPodcast(podcast)}
              >
                {podcast.thumbnailUrl ? (
                  <div className="w-full h-52 bg-foreground/10 overflow-hidden">
                    <img
                      className="w-full h-full object-cover"
                      src={podcast.thumbnailUrl}
                      alt={podcast.title}
                    />
                  </div>
                ) : podcast.mediaType === "video" ? (
                  <div className="w-full aspect-video bg-foreground/10 overflow-hidden pointer-events-none">
                    <iframe
                      className="w-full h-full border-0"
                      src={toYoutubeEmbedUrl(podcast.mediaUrl)}
                      title={podcast.title}
                      tabIndex={-1}
                    />
                  </div>
                ) : (
                  <div className="w-full h-40 bg-foreground/5 flex items-center justify-center">
                    <Music className="w-10 h-10 text-primary/50" />
                  </div>
                )}
                <CardHeader>
                  <div className="flex items-start gap-3">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{podcast.title}</CardTitle>
                      <CardDescription className="mt-1 line-clamp-2">
                        {podcast.description}
                      </CardDescription>
                    </div>
                    <Play className="w-5 h-5 text-primary shrink-0 mt-1" />
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

"""Provider abstraction for inspiration cover images when Sheets URL is absent."""

from abc import ABC, abstractmethod

from schemas.beyond import InspirationItem


class InspirationImageResolver(ABC):
    @abstractmethod
    def resolve(self, item: InspirationItem) -> str | None:
        pass


class NoOpInspirationImageResolver(InspirationImageResolver):
    def resolve(self, item: InspirationItem) -> str | None:
        return None


def enrich_inspiration_covers(
    items: list[InspirationItem],
    resolver: InspirationImageResolver,
) -> list[InspirationItem]:
    enriched: list[InspirationItem] = []
    for item in items:
        if item.cover_image_url:
            enriched.append(item.model_copy(update={"display_cover_url": item.cover_image_url}))
            continue
        resolved = resolver.resolve(item)
        enriched.append(item.model_copy(update={"display_cover_url": resolved}))
    return enriched
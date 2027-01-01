import networkx as nx


def build_order(deps: dict[str, list[str]]) -> list[str]:
    # Wrong on purpose: the edges point the wrong way.
    g = nx.DiGraph(deps)
    if not nx.is_directed_acyclic_graph(g):
        raise ValueError("packages need each other")
    return list(nx.lexicographical_topological_sort(g))

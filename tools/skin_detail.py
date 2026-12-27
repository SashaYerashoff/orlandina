"""Sphynx skin relief in the canonical pose, before rig proportions.

Keep the sculpt cage, topology, individual toe contacts and bone weights.
The same cage also serves as the pattern for clothes. This last shaping
pass is specific to the bare Orlandina skin.
"""

import numpy as np
from scipy import sparse


def bell(t):
    return np.exp(-t * t)


def wide(t):
    return np.exp(-(t**4))


def ease(t):
    a = np.clip(t, 0.0, 1.0)
    return a * a * (3.0 - 2.0 * a)


def protect_facets(p, original, triangles, normal):
    """Keep the original winding of thin faces as the skin is refitted.

    Project only the vertices of a folded triangle along the gradient of
    its projected area. This is a local adjustment, not a resampling of the
    feet or a change to the rig's vertex correspondence.
    """

    def areas(x):
        a, b, c = x[triangles].transpose(1, 0, 2)
        return np.cross(b - a, c - a)

    def norm(x):
        return np.maximum(1e-12, np.linalg.norm(x, axis=1))

    old = areas(original)
    size = norm(old)
    axis = normal[triangles].mean(axis=1)
    axis /= norm(axis)[:, None]
    targets = [(axis, 0.289), (old / size[:, None], 0.078)]
    for _ in range(14):
        changed = False
        for direction, cosine in targets:
            now = areas(p)
            short = np.maximum(0.048 * size, norm(now) * cosine) - (
                now * direction
            ).sum(axis=1)
            bad = short > 1e-9
            if not bad.any():
                continue
            changed = True
            rows = triangles[bad]
            a, b, c = p[rows].transpose(1, 0, 2)
            grad = np.cross(
                np.stack([b - c, c - a, a - b], axis=1), direction[bad, None, :]
            )
            grad *= ease((original[rows, 1] - 0.164) / 0.043)[..., None]
            scale = short[bad] / np.maximum(1e-11, np.sum(grad**2, axis=(1, 2)))
            np.add.at(p, rows, grad * (scale * 1.04)[:, None, None])
        if not changed:
            break
    return p


def finish(points, triangles, plain, ao, sample):
    # Refit the vertices to the soft anatomy under the original drape.
    # This leaves extra rings of vertices in the areas that bend.
    # Relax long thin triangles tangentially before placing the new
    # creases. Interior bones and the footprint itself stay fixed.
    edges = triangles[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)
    links = sparse.csr_matrix(
        (np.ones(len(edges)), (edges[:, 0], edges[:, 1])), shape=(len(points),) * 2
    )
    links = sparse.diags(1.0 / np.asarray(links.sum(1)).ravel()) @ links
    p = points.copy()
    for pass_no in range(6):
        if pass_no < 5:
            p += 0.475 * (links @ p - p)
        grad = np.stack(
            [
                (sample(plain, p + e) - sample(plain, p - e)) / 0.012
                for e in np.eye(3) * 0.006
            ],
            axis=1,
        )
        p -= grad * (sample(plain, p) / np.maximum(0.25, (grad**2).sum(1)))[:, None]
    normal = grad / np.maximum(0.01, np.linalg.norm(grad, axis=1, keepdims=True))
    x, y, z = p.T
    a = abs(x)
    reach = ease((points[:, 1] - 0.164) / 0.092)
    depth = np.zeros(len(x))
    shade = np.ones(len(x))

    # Each wrinkle has a narrow valley and a more gradual bank. They
    # taper at both ends and curve around specific muscle groups.
    def fold(distance, width, power, mask, bank=1.0):
        d = distance / width
        crease = bell(d)
        raised = bell((d - 1.42 * bank) / 1.467)
        depth[:] += (raised * 0.586 - crease) * power * mask
        shade[:] *= 1.0 - power * 16.1 * mask * (crease - 0.129 * raised)

    # Neck coordinates. u rises from the shoulder to the jaw, v points
    # towards the nape. Lengthwise folds open out into a fan at the chest.
    u = (y - 1.015) * 0.85 - (z + 0.52) * 0.527
    v = (y - 1.015) * 0.527 + (z + 0.52) * 0.85
    throat = wide((z + 0.657) / 0.324) * ease((y - 0.813) / 0.191)
    neck = throat * wide((u - 0.223) / 0.228)
    depth -= 0.0119 * neck
    wave = 0.009 * np.sin(21 * v + 0.4) + 0.011 * np.sin(17 * a + 2.9)
    fold(
        u - 0.288 - 0.642 * v + 0.411 * v * v + wave,
        0.016,
        0.0058,
        throat * wide((v + 0.078) / 0.193),
    )
    fold(
        u - 0.218 - 0.547 * v + 1.066 * v * v + wave,
        0.017,
        0.0054,
        throat * wide((v + 0.079) / 0.217),
    )
    fold(
        u - 0.155 - 0.379 * v + 1.88 * v * v - 0.006 * np.sin(16 * a),
        0.014,
        0.0044,
        throat * bell((v + 0.071) / 0.167),
    )
    fold(
        u - 0.097 - 0.211 * v + 1.697 * v * v - 0.009 * np.cos(17 * a),
        0.016,
        0.0045,
        throat * wide((v + 0.088) / 0.149),
    )
    fold(
        u - 0.033 + 0.137 * v + 1.228 * v * v,
        0.015,
        0.0040,
        throat * bell((v + 0.047) / 0.124),
    )
    fold(
        u - 0.351 - 0.791 * v + 0.614 * v * v + 0.017 * np.cos(21 * a),
        0.014,
        0.0044,
        throat * bell((v + 0.042) / 0.179),
    )
    fold(
        u - 0.061 + 0.28 * v + 0.031 * np.sin(11 * a),
        0.013,
        0.0047,
        throat * bell((v + 0.143) / 0.067),
    )
    # Stretch the folds along the sides of the throat. They separate
    # towards the shoulder and taper on the underside of the jaw.
    side = ease((a - 0.024) / 0.069) * throat * bell((u - 0.202) / 0.162)
    tendon = v - 0.198 * (u - 0.113) + 0.63 * (u - 0.215) ** 2
    fold(tendon + 0.128, 0.014, 0.0065, side)
    fold(tendon + 0.075 - 0.103 * (u - 0.212), 0.018, 0.0044, side)
    # Short folds bunch under the occiput and die away at the scapula.
    fold(
        u - 0.298 + 0.436 * v + 0.021 * np.cos(21 * a),
        0.017,
        0.0132,
        throat * bell((v - 0.14) / 0.117),
        -1,
    )
    fold(
        u - 0.231 + 0.592 * v - 0.022 * np.sin(18 * a),
        0.016,
        0.0116,
        throat * wide((v - 0.137) / 0.117),
        -1,
    )
    fold(
        u - 0.159 + 0.405 * v - 0.018 * np.sin(18 * a),
        0.016,
        0.0083,
        throat * bell((v - 0.161) / 0.098),
    )
    fold(
        u - 0.107 + 0.369 * v + 0.013 * np.cos(19 * a),
        0.016,
        0.0083,
        throat * bell((v - 0.193) / 0.123),
        -1,
    )
    # Muscle of the upper arm and the loose line running back from the axilla.
    side = ease((a - 0.08) / 0.094)
    arm = wide((y - 0.886) / 0.224) * side
    bend = z + 0.313 + 0.221 * (y - 0.974) - 0.956 * (y - 0.93) ** 2
    fold(bend - 0.009 * np.sin(24 * y), 0.02, 0.0105, arm, -1)
    fold(
        bend - 0.057 + 0.016 * np.sin(14 * y),
        0.017,
        0.0097,
        side * wide((y - 0.923) / 0.211),
    )
    fold(
        bend - 0.108 + 0.017 * np.sin(11 * y - 0.94),
        0.017,
        0.0094,
        side * bell((y - 0.873) / 0.193),
    )
    fold(
        bend - 0.156 + 0.237 * (y - 0.942),
        0.016,
        0.0089,
        side * wide((y - 0.818) / 0.153),
    )
    fold(
        z + 0.123 + 0.469 * (y - 0.883) - 1.671 * (y - 0.882) ** 2,
        0.019,
        0.0081,
        side * wide((y - 1.071) / 0.112),
    )
    fold(
        z + 0.084 + 0.417 * (y - 0.857) - 1.89 * (y - 0.874) ** 2,
        0.014,
        0.0059,
        side * wide((y - 1.016) / 0.164),
    )
    front = z + 0.468 - 0.316 * (0.942 - y)
    depth += 0.0091 * bell(front / 0.106) * arm
    axilla = side * wide((z + 0.534) / 0.133)
    fold(
        front + 0.111 - 0.036 * np.sin(14 * y),
        0.021,
        0.0071,
        axilla * bell((y - 0.845) / 0.112),
        -1.0,
    )
    fold(
        front + 0.143 - 0.022 * np.sin(17 * y) + 0.064 * (y - 0.892),
        0.016,
        0.0061,
        axilla * bell((y - 0.898) / 0.084),
    )
    fold(
        y - 0.703 + 0.38 * (z + 0.413) - 1.83 * (z + 0.394) ** 2,
        0.016,
        0.0074,
        side * bell((z + 0.416) / 0.091),
        -1,
    )
    fold(
        y - 0.663 + 0.34 * (z + 0.412) + 0.015 * np.cos(15 * a),
        0.013,
        0.0059,
        side * wide((z + 0.465) / 0.097),
    )
    fold(
        z + 0.392 - 0.264 * (y - 0.986) - 1.151 * (y - 0.922) ** 2,
        0.019,
        0.0081,
        side * bell((y - 1.026) / 0.123),
    )
    fold(
        y - 0.993 - 0.24 * (a - 0.118) + 0.181 * (z + 0.691),
        0.015,
        0.0056,
        wide((z + 0.691) / 0.062) * bell((a - 0.064) / 0.074),
    )
    # The flank stretches over the ribs and gathers at the leading edge
    # of the thigh. Give the hip a fuller curve than the hollow waist.
    flank = wide((y - 0.922) / 0.254)
    hip = z - 0.247 - 0.251 * (y - 0.938) - 1.36 * (y - 0.931) ** 2
    fold(hip + 0.009 * np.sin(19 * y), 0.022, 0.0129, flank * side)
    fold(
        hip + 0.067 - 0.37 * (y - 0.902),
        0.016,
        0.0065,
        side * bell((y - 0.962) / 0.129),
    )
    fold(
        hip - 0.046 - 0.146 * (y - 0.902),
        0.014,
        0.0089,
        side * bell((y - 0.926) / 0.155),
    )
    fold(
        hip + 0.104 - 0.611 * (y - 0.919),
        0.019,
        0.0071,
        side * bell((y - 1.061) / 0.094),
    )
    fold(
        hip - 0.096 - 0.273 * (y - 0.896),
        0.013,
        0.0081,
        side * bell((y - 1.086) / 0.109),
    )
    fold(
        hip - 0.119 - 0.437 * (y - 0.918),
        0.015,
        0.0091,
        side * bell((y - 1.13) / 0.103),
    )
    fold(
        hip - 0.192 - 0.472 * (y - 0.899),
        0.014,
        0.0053,
        side * bell((y - 1.119) / 0.117),
    )
    fold(
        hip - 0.112 - 0.024 * np.cos(y * 19),
        0.016,
        0.0063,
        side * bell((y - 0.931) / 0.123),
    )
    depth += 0.008 * side * bell((y - 0.882) / 0.208) * bell((z - 0.431) / 0.137)
    depth -= 0.0062 * flank * bell((z - 0.14) / 0.111)
    rump = wide((z - 0.638) / 0.124) * wide((y - 1.019) / 0.128)
    fold(z - 0.663 + 0.361 * (y - 1.012) + 0.042 * np.sin(23 * a), 0.014, 0.0076, rump)
    fold(
        z - 0.591 + 0.245 * (y - 1.012) + 0.032 * np.sin(19 * a),
        0.017,
        0.0053,
        rump,
        -1,
    )
    # Tucks on the soft side of joints, fading into the long tendons.
    elbow = bell((z + 0.334) / 0.124) * wide((y - 0.598) / 0.146)
    fold(y - 0.586 - 0.24 * (z + 0.364) - 1.61 * (z + 0.315) ** 2, 0.013, 0.0061, elbow)
    fold(y - 0.632 + 0.19 * (z + 0.352) + 0.008 * np.cos(31 * x), 0.015, 0.0047, elbow)
    hock = wide((z - 0.589) / 0.109) * wide((y - 0.32) / 0.117)
    fold(y - 0.337 - 0.447 * (z - 0.568) - 0.011 * np.sin(19 * a), 0.014, 0.0054, hock)
    fold(y - 0.287 - 0.244 * (z - 0.533), 0.014, 0.0043, hock)
    fold(
        y - 0.623 - 0.81 * (z - 0.31) + 0.009 * np.sin(21 * x),
        0.016,
        0.0052,
        wide((z - 0.313) / 0.129) * side,
    )
    fold(
        y - 0.681 + 0.221 * (z - 0.341) - 0.016 * np.cos(31 * a),
        0.015,
        0.0049,
        wide((z - 0.317) / 0.078) * side,
    )
    wrist = wide((z + 0.481) / 0.087) * wide((y - 0.203) / 0.084)
    fold(y - 0.219 + 0.317 * (z + 0.46) - 0.013 * np.sin(27 * a), 0.012, 0.0062, wrist)
    fold(y - 0.177 - 0.157 * (z + 0.484) - 0.003 * np.cos(51 * a), 0.012, 0.0057, wrist)

    sculpted = p + depth[:, None] * normal
    final = points + reach[:, None] * (sculpted - points)
    tint = np.clip(0.976 + (ao - 0.976) * 0.521, 0.562, 1.0) * shade
    return protect_facets(final, points, triangles, normal), ao + reach * (tint - ao)


def rest_targets(points, triangles, joints, weights):
    """Pose-space corrections for the loose skin at very deep bends.

    Relax the posed skin across joints, then take the displacement back
    into bind space. Damped least squares limits motion at near-singular
    elbows. All contact vertices, bone indices and weights stay intact.
    """
    import subprocess
    from pathlib import Path

    data = subprocess.check_output(["node", str(Path(__file__).with_name("drape.mjs"))])
    poses = (
        np.frombuffer(data, dtype=np.float32).reshape(3, -1, 4, 4).transpose(0, 1, 3, 2)
    )
    edges = triangles[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2)
    links = sparse.csr_matrix(
        (np.ones(len(edges)), (edges[:, 0], edges[:, 1])), shape=(len(points),) * 2
    )
    links = sparse.diags(1.0 / np.asarray(links.sum(1)).ravel()) @ links
    x, y, z = points.T
    reach = ease((y - 0.29) / 0.31) * (1.0 - ease((y - 1.42) / 0.139))
    torso = np.sum(weights * (joints < 3), axis=1)
    belly = (
        ease((y - 0.622) / 0.146)
        * (1.0 - ease((y - 0.957) / 0.331))
        * wide((z + 0.029) / 0.482)
    )
    belly *= ease((torso - 0.122) / 0.836)

    def unit(v):
        return v / np.maximum(1e-10, np.linalg.norm(v, axis=1, keepdims=True))

    def normals(shape):
        result = np.zeros_like(shape)
        a, b, c = shape[triangles].transpose(1, 0, 2)
        areas = np.cross(b - a, c - a)
        for i in range(3):
            np.add.at(result, triangles[:, i], areas)
        return unit(result)

    bind_normal = normals(points.astype(np.float64))
    targets = []
    lighting = []
    for mode, matrices in enumerate(poses):
        blend = np.einsum("nj,njab->nab", weights, matrices[joints].astype(np.float64))
        basis = blend[:, :3, :3]
        rest = np.einsum("nij,nj->ni", basis, points) + blend[:, :3, 3]
        q = rest.copy()
        for _ in range(36):
            q += 0.652 * (links @ q - q)
        delta = (q - rest) * reach[:, None]
        # Let the sleeping belly spread and settle between the folded legs.
        if mode < 2:
            delta[:, 1] -= 0.149 * belly
            delta[:, 0] += 0.168 * x * belly
            # The elbow pads settle while the wrist and toes stay planted.
            elbow = wide((z + 0.438) / 0.173) * wide((y - 0.734) / 0.266)
            delta[:, 1] -= 0.066 * elbow
            delta[:, 0] += 0.052 * x * elbow
        thigh = bell((z - 0.451) / 0.151) * bell((y - 0.915) / 0.249)
        delta[:, 1] -= 0.048 * thigh * (1.0 - torso)
        # Diffuse across the edge of each muscle to avoid a hard step.
        for _ in range(7):
            delta += 0.669 * (links @ delta - delta)
        delta *= reach[:, None]
        desired = rest + delta
        delta[:, 1] += np.maximum(0.0, 0.017 - desired[:, 1]) * reach
        inv = basis.transpose(0, 2, 1)
        rhs = inv @ delta[:, :, None]
        correction = np.linalg.solve(inv @ basis + 0.026 * np.eye(3), rhs)[:, :, 0]
        packed = np.rint(correction * 100000.0)
        assert np.isfinite(packed).all() and np.max(np.abs(packed)) < 32768
        targets.append(packed.astype("<i2").tobytes())
        # Reorient the diffuse highlight over the bent elbows and ribs.
        # Keep the original normals in deep, self-occluding creases.
        actual = rest + np.einsum("nij,nj->ni", basis, correction)
        after = unit(links @ normals(actual))
        before = unit(np.einsum("nij,nj->ni", basis, bind_normal))
        align = ease((np.sum(after * before, axis=1) + 0.14) / 0.654)
        change = (after - before) * (0.87 * align[:, None])
        for _ in range(2):
            change = links @ change
        bend = np.linalg.solve(
            inv @ basis + 0.071 * np.eye(3), inv @ change[:, :, None]
        )[:, :, 0]
        lighting.append(
            np.rint(np.clip(bend * reach[:, None], -1.0, 1.0) * 127.0)
            .astype("i1")
            .tobytes()
        )
    return b"NAP1" + b"".join(targets + lighting)

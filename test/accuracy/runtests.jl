# TwoFloat accuracy tests

using Pkg
Pkg.instantiate()

const is_ci = get(ENV, "CI", "false") == "true"
const use_ansi = !is_ci && get(stdout, :color, false)

include("./setup.jl")

debug = "--debug" in ARGS
verbose = debug || "--verbose" in ARGS
ENV["JULIA_DEBUG"] = debug ? "all" : ""

@testset verbose=true "TwoFloat - Acccuracy // Error Bound" begin

    @testset verbose=true "Basic Arithmetic ───────────────────" begin
        include("./testset/arithmetic.jl")
    end

    @testset verbose=true "Math Functions ─────────────────────" begin
        include("./testset/math.jl")
        include("./testset/trig-hyp.jl")
    end

    @testset verbose=true "Helper Functions ───────────────────" begin
        include("./testset/twof64.jl")
    end

    @testset verbose=true "Function Coverage ──────────────────" begin
        # Ensure all functions that have produced outputs are actually tested
        # (independently of code coverage)
        for (fn, covered) in coverage
            @test (fn, covered) == (fn, true)
        end
    end
end
println()

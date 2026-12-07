using Test
using JSON
using DataStructures
using Distributed
using Accessors

setprecision(BigFloat, 512)

const TwoF64 = Tuple{Float64, Float64}
const VecF64 = Vector{Float64}
const VecTwo = Vector{TwoF64}
const RationalTuple = Tuple{BigInt, BigInt}

Base.convert(::Type{BigInt}, x::AbstractString) = Base.BigInt(x)
Base.BigInt(x::AbstractString) = Base.parse(BigInt, x);

const split_max = prevfloat(floatmax(Float64)/(2^27 + 1))
const u = big(2.0)^-precision(Float64)
const ε₀ = big(eps(0.0))

const rel_err_default = big(1e-30)
const rel_err_uf_default = big(1e-25)
const abs_err_min_default = 3ε₀

const coverage = OrderedDict{String, Bool}()
const all_passed = OrderedDict{String, Bool}()

struct ArgsList
    op1::Union{Vector{Tuple{Float64}},Nothing}
    op2::Union{Vector{Tuple{TwoF64}},Nothing}
    op11::Union{Vector{Tuple{Float64,Float64}},Nothing}
    op12::Union{Vector{Tuple{Float64,TwoF64}},Nothing}
    op21::Union{Vector{Tuple{TwoF64,Float64}},Nothing}
    op22::Union{Vector{Tuple{TwoF64,TwoF64}},Nothing}
    op1n::Union{Vector{Tuple{Float64,Int64}},Nothing}
    op2n::Union{Vector{Tuple{TwoF64,Int64}},Nothing}
    opa1::Union{Vector{Tuple{VecF64}},Nothing}
    opa2::Union{Vector{Tuple{VecTwo}},Nothing}
    exp1::Union{Vector{Tuple{Float64}},Nothing}
    exp2::Union{Vector{Tuple{TwoF64}},Nothing}
    str::Union{Vector{Tuple{String}},Nothing}
    r::Union{Vector{Tuple{RationalTuple}},Nothing}
end

struct TestSet
    argsList::ArgsList
    fnOutput::OrderedDict{String, Vector{TwoF64}}
end

iscallable(f) = !isempty(methods(f))

function twosum(x::Float64, y::Float64):: TwoF64
    hi = x + y;
    x1 = hi - y;
    y1 = hi - x1;
    return (hi, x - x1 + (y - y1))
end

function Test.record(ts::Test.DefaultTestSet, t::Union{Test.Fail, Test.Error})
    m = match(r"^\w+", ts.description)
    if m !== nothing
        all_passed[m.match] = false
    end
    if Main.myid() == 1
        printstyled(ts.description, ": ", color=:white)
        if !debug && t isa Test.Fail && t.test_type == :test
            tt = @set t.data = nothing
            print(tt)
        else
            print(t)
        end
        println()
    end
    push!(ts.results, t)
    return t
end

function _test(fn_data::Dict{String, Any})
    fn = fn_data["fn"]
    args = fn_data["args"]
    compute = fn_data["compute"]
    output = fn_output[fn]
    process_args = get(fn_data, "process_args", nothing)
    abs_err_min = get(fn_data, "abs_err_min", abs_err_min_default)
    rel_err_bound = get(fn_data, "rel_err_bound", rel_err_default)
    abs_err_bound = get(fn_data, "abs_err_bound", (r, _) -> abs(rel_err_bound * r))

    spuf = get(fn_data, "spurious_underflow", (r, _) -> false)
    rel_err_bound_spuf = get(fn_data, "rel_err_bound_spuf", (_...) -> rel_err_bound)
    abs_err_bound_spuf = (r, _args) -> abs(rel_err_bound_spuf(r, _args, rel_err_bound, abs_err_min) * r)

    max_rel_err = (0.0, ())
    avg_psum = big(0.0)
    avg_count = 0

    overflow = 0
    underflow = 0
    spurious_overflow = 0
    spurious_underflow = 0

    all_passed[fn] = true

    @test length(args) == length(output)

    for (i, fnargs) in enumerate(args)
        if iscallable(process_args)
            fnargs = process_args(fnargs...)
        end
        zhi, zlo = output[i]
        z = big(zhi) + big(zlo)
        r = compute(fnargs...)
        if abs(r) > floatmax(Float64) || !isfinite(r)
            overflow += 1
            @test !isfinite(zhi + zlo)
        elseif isnan(z)
            # assume spurious overflow
            spurious_overflow += 1
        elseif abs(r) * u^2 < ε₀
            underflow += !(r == 0 == z)
            @test abs(z - r) ≤ abs_err_bound(r, fnargs) + abs_err_min
        elseif spuf(r, fnargs)
            spurious_underflow += 1
            @test abs(z - r) ≤ abs_err_bound_spuf(r, fnargs)
        else
            rel_err = abs((z - r) / r)
            avg_psum, avg_count = avg_psum + rel_err, avg_count + 1
            if rel_err > max_rel_err[1]
                max_rel_err = (Float64(rel_err), fnargs)
            end
            @test abs(z - r) ≤ abs_err_bound(r, fnargs)
        end
    end

    coverage[fn] = true
    max_err, max_args = max_rel_err
    avg = avg_count > 0 ? Float64(avg_psum / avg_count) : 0.0

    if verbose
        @info("$fn relative error", avg, max=max_err, (debug ? (;
            max_args,
            normal=avg_count,
            overflow,
            spurious_overflow,
            underflow,
            spurious_underflow,
            total=length(args)
        ) : (;))...)
        println()
    elseif use_ansi
        check, color = all_passed[fn] ? ("  ✓ ", :green) : ("  ✗ ", :red)
        print("\033[2K")
        printstyled(check; color)
        print(fn, "\r")
        flush(stdout)
    end
end

